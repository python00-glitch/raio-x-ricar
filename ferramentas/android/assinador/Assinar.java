import com.android.apksig.ApkSigner;
import com.android.apksig.ApkVerifier;
import java.io.File;
import java.io.FileInputStream;
import java.nio.file.Files;
import java.security.KeyFactory;
import java.security.PrivateKey;
import java.security.cert.CertificateFactory;
import java.security.cert.X509Certificate;
import java.security.spec.PKCS8EncodedKeySpec;
import java.util.Base64;
import java.util.Collections;

/** java Assinar chave.pem certificado.pem entrada.apk saida.apk */
public class Assinar {
    public static void main(String[] a) throws Exception {
        String pem = new String(Files.readAllBytes(new File(a[0]).toPath()), "US-ASCII").replaceAll("-----[^-]+-----", "").replaceAll("\\s", "");
        PrivateKey k = KeyFactory.getInstance("RSA").generatePrivate(new PKCS8EncodedKeySpec(Base64.getDecoder().decode(pem)));
        X509Certificate c; try (FileInputStream f = new FileInputStream(a[1])) { c = (X509Certificate) CertificateFactory.getInstance("X.509").generateCertificate(f); }
        ApkSigner.SignerConfig s = new ApkSigner.SignerConfig.Builder("RICAR", k, Collections.singletonList(c)).build();
        new ApkSigner.Builder(Collections.singletonList(s)).setInputApk(new File(a[2])).setOutputApk(new File(a[3])).setMinSdkVersion(24).setV1SigningEnabled(true).setV2SigningEnabled(true).setV3SigningEnabled(true).build().sign();
        ApkVerifier.Result r = new ApkVerifier.Builder(new File(a[3])).setMinCheckedPlatformVersion(24).build().verify();
        System.out.println("assinatura valida=" + r.isVerified() + " v2=" + r.isVerifiedUsingV2Scheme() + " v3=" + r.isVerifiedUsingV3Scheme() + " erros=" + r.getErrors() + " avisos=" + r.getWarnings().size());
        if (!r.isVerified()) System.exit(1);
    }
}
