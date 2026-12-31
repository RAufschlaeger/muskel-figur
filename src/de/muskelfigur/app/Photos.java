// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
package de.muskelfigur.app;

import android.content.ClipData;
import android.content.ContentValues;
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
import java.io.OutputStream;
import java.nio.file.Files;
import java.util.ArrayList;
import org.json.JSONArray;
import org.json.JSONException;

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
            Toast.makeText(a, camera ? Lang.t("Keine Kamera-App gefunden.") : Lang.t("Die Galerie lässt sich nicht öffnen."), Toast.LENGTH_LONG).show();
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
                wrong = Lang.t("Das Foto ließ sich nicht lesen.");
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

    /** Copies photos out of the app into the gallery, folder "Muskel Figur", and hands them on if wanted: [{id, name}]. Returns how many it were. */
    static int out(MainActivity a, String json, boolean share) {
        ArrayList<Uri> done = new ArrayList<>();
        try {
            JSONArray l = new JSONArray(json);
            for (int n = 0; n < l.length(); n++) {
                String id = l.getJSONObject(n).getString("id");
                File f = file(a, id);
                if (f == null || !f.exists()) continue;
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, l.getJSONObject(n).getString("name"));
                v.put(MediaStore.MediaColumns.MIME_TYPE, "image/jpeg");
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, "Pictures/Muskel Figur");
                v.put(MediaStore.MediaColumns.DATE_TAKEN, Long.parseLong(id)); // the id is the time
                Uri to = a.getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
                if (to == null) throw new IOException();
                try (OutputStream o = a.getContentResolver().openOutputStream(to)) {
                    Files.copy(f.toPath(), o);
                } catch (IOException | RuntimeException e) {
                    a.getContentResolver().delete(to, null, null); // no empty picture stays behind
                    throw e;
                }
                done.add(to);
            }
        } catch (IOException | JSONException | RuntimeException e) {
            say(a, done.isEmpty() ? Lang.t("Die Fotos ließen sich nicht speichern.") : Lang.t("Nicht alle Fotos ließen sich speichern."));
            return 0;
        }
        if (done.isEmpty()) say(a, Lang.t("Das Foto ist nicht mehr da."));
        else if (!share) say(a, (done.size() == 1 ? Lang.t("1 Foto") : done.size() + Lang.t(" Fotos")) + Lang.t(" in der Galerie, Ordner Muskel Figur"));
        else {
            boolean one = done.size() == 1;
            Intent send = new Intent(one ? Intent.ACTION_SEND : Intent.ACTION_SEND_MULTIPLE).setType("image/jpeg").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            if (one) send.putExtra(Intent.EXTRA_STREAM, done.get(0)); else send.putParcelableArrayListExtra(Intent.EXTRA_STREAM, done);
            ClipData clip = ClipData.newRawUri(null, done.get(0));
            for (int n = 1; n < done.size(); n++) clip.addItem(new ClipData.Item(done.get(n)));
            send.setClipData(clip);
            a.runOnUiThread(() -> a.open(Intent.createChooser(send, Lang.t("Foto teilen"))));
        }
        return done.size();
    }

    private static void say(MainActivity a, String text) { a.runOnUiThread(() -> Toast.makeText(a, text, Toast.LENGTH_LONG).show()); }

    static void delete(Context c, String id) {
        File f = file(c, id);
        if (f != null) f.delete();
    }
}
