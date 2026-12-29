// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
package de.muskelfigur.app;

import android.content.ClipData;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.ImageDecoder;
import android.net.Uri;
import android.os.Build;
import android.provider.MediaStore;
import android.util.Base64;
import android.widget.Toast;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;

/** The person's photos: small copies in the private folder of the app, without place or camera data. They are in no gallery and in no backup. */
final class Photos {
    static final int CAMERA = 11, GALLERY = 12, LONGEST = 1280;

    private Photos() {}

    private static File dir(Context c) {
        File d = new File(c.getFilesDir(), "photos");
        d.mkdirs();
        return d;
    }

    static File file(Context c, String id) { return id.matches("\\d{1,15}") ? new File(dir(c), id + ".jpg") : null; }

    static String state(Context c) { return "{\"list\":" + Store.prefs(c).getString("photos", "[]") + ",\"fresh\":\"" + Store.prefs(c).getString("photofresh", "") + "\",\"target\":\"" + Store.prefs(c).getString("phototarget", "") + "\"}"; }

    /** Takes a photo with the camera app or lets the person pick one. The target says where in the app it belongs. */
    @SuppressWarnings("deprecation")
    static void pick(MainActivity a, boolean camera, String target) {
        if (!target.matches("[a-z]{1,12}")) return;
        Store.put(a, "phototarget", target);
        Intent i;
        if (camera) {
            // Since the app has a camera page of its own, the phone wants this permission for the camera app too.
            if (a.checkSelfPermission(android.Manifest.permission.CAMERA) != android.content.pm.PackageManager.PERMISSION_GRANTED) {
                a.requestPermissions(new String[] {android.Manifest.permission.CAMERA}, 3);
                return;
            }
            CameraFile.at(a).delete();
            i = new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, CameraFile.URI).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
            i.setClipData(ClipData.newRawUri("", CameraFile.URI));
        } else if (Build.VERSION.SDK_INT >= 33) {
            i = new Intent(MediaStore.ACTION_PICK_IMAGES).setType("image/*");
        } else {
            i = new Intent(Intent.ACTION_GET_CONTENT).setType("image/*").addCategory(Intent.CATEGORY_OPENABLE);
        }
        try {
            a.startActivityForResult(i, camera ? CAMERA : GALLERY);
        } catch (RuntimeException e) {
            Toast.makeText(a, camera ? "Keine Kamera-App gefunden." : "Die Galerie lässt sich nicht öffnen.", Toast.LENGTH_LONG).show();
        }
    }

    static void arrived(MainActivity a, int code, Intent data) {
        Context c = a.getApplicationContext();
        Uri from = code == CAMERA ? null : data == null ? null : data.getData();
        if (code == GALLERY && from == null) return;
        new Thread(() -> {
            String wrong = null;
            try {
                ImageDecoder.Source s = code == CAMERA ? ImageDecoder.createSource(CameraFile.at(c)) : ImageDecoder.createSource(c.getContentResolver(), from);
                Bitmap b = ImageDecoder.decodeBitmap(s, (d, info, src) -> { // turned upright by the decoder
                    int w = info.getSize().getWidth(), h = info.getSize().getHeight();
                    double z = Math.min(1, (double) LONGEST / Math.max(w, h));
                    d.setTargetSize(Math.max(1, (int) Math.round(w * z)), Math.max(1, (int) Math.round(h * z)));
                    d.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
                });
                String id = String.valueOf(System.currentTimeMillis());
                try (FileOutputStream o = new FileOutputStream(file(c, id))) {
                    if (!b.compress(Bitmap.CompressFormat.JPEG, 85, o)) throw new IOException();
                }
                Store.put(c, "photofresh", id);
            } catch (IOException | RuntimeException | OutOfMemoryError e) {
                wrong = "Das Foto ließ sich nicht lesen.";
            } finally {
                if (code == CAMERA) CameraFile.at(c).delete();
            }
            String say = wrong;
            a.runOnUiThread(() -> {
                if (say != null) Toast.makeText(a, say, Toast.LENGTH_LONG).show();
                a.refresh();
            });
        }).start();
    }

    /** A picture from the camera page of the app. Returns its id, or "" where it is none. */
    static String save(Context c, String base64) {
        try {
            byte[] b = Base64.decode(base64, Base64.NO_WRAP);
            BitmapFactory.Options o = new BitmapFactory.Options();
            o.inJustDecodeBounds = true;
            BitmapFactory.decodeByteArray(b, 0, b.length, o);
            if (o.outWidth <= 0 || !"image/jpeg".equals(o.outMimeType)) return "";
            String id = String.valueOf(System.currentTimeMillis());
            try (FileOutputStream f = new FileOutputStream(file(c, id))) { f.write(b); }
            return id;
        } catch (IOException | RuntimeException e) {
            return "";
        }
    }

    /** The photo as Base64, no longer than px on either side. */
    static String read(Context c, String id, int px) {
        File f = file(c, id);
        if (f == null || !f.exists()) return "";
        Bitmap b = BitmapFactory.decodeFile(f.getPath());
        if (b == null) return "";
        double z = Math.min(1, (double) px / Math.max(b.getWidth(), b.getHeight()));
        if (z < 1) b = Bitmap.createScaledBitmap(b, Math.max(1, (int) (b.getWidth() * z)), Math.max(1, (int) (b.getHeight() * z)), true);
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        b.compress(Bitmap.CompressFormat.JPEG, 85, o);
        return Base64.encodeToString(o.toByteArray(), Base64.NO_WRAP);
    }

    static void delete(Context c, String id) {
        File f = file(c, id);
        if (f != null) f.delete();
    }
}
