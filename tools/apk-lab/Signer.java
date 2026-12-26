// Signs and verifies APKs with Google's apksig library. Run by apklab.py as a
// single-file program: java -cp apksig.jar Signer.java <sign|verify> ...
// Passwords arrive through the environment so they never show in process lists.

import com.android.apksig.ApkSigner;
import com.android.apksig.ApkVerifier;

import java.io.File;
import java.security.Key;
import java.security.KeyStore;
import java.security.MessageDigest;
import java.security.PrivateKey;
import java.security.cert.Certificate;
import java.security.cert.X509Certificate;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public class Signer {
    public static void main(String[] args) throws Exception {
        try {
            if (args.length == 5 && args[0].equals("sign")) {
                sign(new File(args[1]), new File(args[2]), new File(args[3]), args[4]);
            } else if (args.length == 2 && args[0].equals("verify")) {
                verify(new File(args[1]));
            } else {
                throw new IllegalArgumentException("usage: sign <in> <out> <keystore> <alias> | verify <apk>");
            }
        } catch (Exception e) {
            System.err.println(e.getClass().getSimpleName() + ": " + e.getMessage());
            System.exit(1);
        }
    }

    private static void sign(File in, File out, File keystore, String alias) throws Exception {
        char[] storePass = System.getenv("APKLAB_KS_PASS").toCharArray();
        String keyPassEnv = System.getenv("APKLAB_KEY_PASS");
        char[] keyPass = keyPassEnv == null || keyPassEnv.isEmpty() ? storePass : keyPassEnv.toCharArray();

        KeyStore store = KeyStore.getInstance(keystore, storePass); // detects JKS / PKCS12
        if (alias.isEmpty()) {
            List<String> aliases = Collections.list(store.aliases());
            aliases.removeIf(a -> !isKey(store, a));
            if (aliases.size() != 1) {
                throw new IllegalArgumentException("choose a key with --alias; the keystore has " + aliases);
            }
            alias = aliases.get(0);
        }
        Key key = store.getKey(alias, keyPass);
        if (!(key instanceof PrivateKey)) {
            throw new IllegalArgumentException("no private key named '" + alias + "' in the keystore");
        }
        List<X509Certificate> chain = new ArrayList<>();
        for (Certificate c : store.getCertificateChain(alias)) {
            chain.add((X509Certificate) c);
        }
        ApkSigner.SignerConfig signer =
            new ApkSigner.SignerConfig.Builder("CERT", (PrivateKey) key, chain).build();
        new ApkSigner.Builder(Collections.singletonList(signer))
            .setInputApk(in)
            .setOutputApk(out)
            .setV1SigningEnabled(true)
            .setV2SigningEnabled(true)
            .setV3SigningEnabled(true)
            .build()
            .sign();
    }

    private static boolean isKey(KeyStore store, String alias) {
        try {
            return store.isKeyEntry(alias);
        } catch (Exception e) {
            return false;
        }
    }

    // Prints key=value lines, which apklab.py parses.
    private static void verify(File apk) throws Exception {
        ApkVerifier.Result r = new ApkVerifier.Builder(apk).build().verify();
        System.out.println("verified=" + r.isVerified());
        System.out.println("v1=" + r.isVerifiedUsingV1Scheme());
        System.out.println("v2=" + r.isVerifiedUsingV2Scheme());
        System.out.println("v3=" + r.isVerifiedUsingV3Scheme());
        for (X509Certificate c : r.getSignerCertificates()) {
            StringBuilder hex = new StringBuilder();
            for (byte b : MessageDigest.getInstance("SHA-256").digest(c.getEncoded())) {
                hex.append(String.format("%02x", b));
            }
            System.out.println("subject=" + c.getSubjectX500Principal().getName().replaceAll("[\\r\\n]", " "));
            System.out.println("sha256=" + hex);
            System.out.println("expires=" + c.getNotAfter().toInstant());
        }
        for (Object e : r.getAllErrors()) {
            System.out.println("error=" + e.toString().replaceAll("[\\r\\n]", " "));
        }
    }
}
