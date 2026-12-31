// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
package de.muskelfigur.app;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Arrays;
import java.util.zip.GZIPInputStream;
import java.util.zip.GZIPOutputStream;
import javax.crypto.Cipher;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.PBEKeySpec;
import javax.crypto.spec.SecretKeySpec;

/** One file of a backup: "MFB1", then 0 and the packed content, or 1, salt, nonce and the packed content under the person's password (PBKDF2, AES-GCM). No Android here. */
final class Crypt {
    private static final byte[] HEAD = "MFB1".getBytes(StandardCharsets.US_ASCII);
    static final int ROUNDS = 300000;
    private static String lastFor;
    private static byte[] lastKey;

    private Crypt() {}

    static byte[] random(int n) {
        byte[] b = new byte[n];
        new SecureRandom().nextBytes(b);
        return b;
    }

    static String sha(byte[] b) throws GeneralSecurityException {
        StringBuilder s = new StringBuilder();
        for (byte x : MessageDigest.getInstance("SHA-256").digest(b)) s.append(String.format("%02x", x));
        return s.toString();
    }

    /** The key is slow to make, on purpose: the last one is kept, because all files of one phone share the salt. */
    private static synchronized SecretKeySpec key(String password, byte[] salt) throws GeneralSecurityException {
        String of = password + "\n" + Arrays.toString(salt);
        if (!of.equals(lastFor)) {
            lastKey = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(new PBEKeySpec(password.toCharArray(), salt, ROUNDS, 256)).getEncoded();
            lastFor = of;
        }
        return new SecretKeySpec(lastKey, "AES");
    }

    static byte[] pack(byte[] plain, String password, byte[] salt) throws IOException, GeneralSecurityException {
        ByteArrayOutputStream z = new ByteArrayOutputStream();
        try (GZIPOutputStream g = new GZIPOutputStream(z)) { g.write(plain); }
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        out.write(HEAD);
        if (password.isEmpty()) {
            out.write(0);
            out.write(z.toByteArray());
            return out.toByteArray();
        }
        byte[] nonce = random(12);
        Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
        c.init(Cipher.ENCRYPT_MODE, key(password, salt), new GCMParameterSpec(128, nonce));
        out.write(1);
        out.write(salt);
        out.write(nonce);
        out.write(c.doFinal(z.toByteArray()));
        return out.toByteArray();
    }

    static boolean locked(byte[] b) throws IOException {
        if (b.length < 6 || !Arrays.equals(Arrays.copyOf(b, 4), HEAD) || b[4] < 0 || b[4] > 1) throw new IOException(Lang.t("Das ist kein Backup dieser App."));
        return b[4] == 1;
    }

    /** Fails with a GeneralSecurityException where the password is wrong or a byte was changed. */
    static byte[] unpack(byte[] b, String password) throws IOException, GeneralSecurityException {
        byte[] z;
        if (locked(b)) {
            if (b.length < 49) throw new IOException(Lang.t("Das Backup ist unvollständig."));
            Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
            c.init(Cipher.DECRYPT_MODE, key(password, Arrays.copyOfRange(b, 5, 21)), new GCMParameterSpec(128, Arrays.copyOfRange(b, 21, 33)));
            z = c.doFinal(b, 33, b.length - 33);
        } else {
            z = Arrays.copyOfRange(b, 5, b.length);
        }
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] part = new byte[8192];
        try (InputStream in = new GZIPInputStream(new ByteArrayInputStream(z))) {
            for (int n; (n = in.read(part)) > 0; ) {
                out.write(part, 0, n);
                if (out.size() > 60000000) throw new IOException(Lang.t("Das Backup ist zu groß."));
            }
        }
        return out.toByteArray();
    }
}
