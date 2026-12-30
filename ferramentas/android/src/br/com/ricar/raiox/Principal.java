package br.com.ricar.raiox;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.DialogInterface;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.net.Uri;
import android.os.Bundle;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Abre o Raio-X RiCar guardado dentro do proprio APK (pasta assets/app). Nada e baixado da internet. */
public class Principal extends Activity {
    /** Endereco reservado pelo Android para arquivos do proprio app; nenhum pedido a ele sai do aparelho. */
    static final String CASA = "appassets.androidplatform.net";
    static final int CHROME_MINIMO = 108;
    private WebView tela;

    @Override protected void onCreate(Bundle antes) {
        super.onCreate(antes);
        if (getResources().getConfiguration().smallestScreenWidthDp < 600) setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
        abrir();
    }

    private void abrir() {
        try { tela = new WebView(this); } catch (RuntimeException e) { avisarNavegador(); return; }
        tela.setBackgroundColor(0xFF04135C);
        WebSettings s = tela.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        tela.addJavascriptInterface(new Aparelho(), "Aparelho");
        tela.setWebViewClient(new Cliente());
        setContentView(tela);
        tela.loadUrl("https://" + CASA + "/index.html");
        Matcher m = Pattern.compile("Chrome/(\\d+)").matcher(String.valueOf(s.getUserAgentString()));
        if (m.find() && Integer.parseInt(m.group(1)) < CHROME_MINIMO) avisarNavegador();
    }

    private void avisarNavegador() {
        new AlertDialog.Builder(this).setTitle("Atualize o Android System WebView")
            .setMessage("O Raio-X precisa de uma vers\u00e3o mais nova dele para mostrar o carro em 3D. A atualiza\u00e7\u00e3o \u00e9 gr\u00e1tis na Play Store.")
            .setPositiveButton("Abrir a Play Store", new DialogInterface.OnClickListener() {
                @Override public void onClick(DialogInterface d, int q) { sair(Uri.parse("market://details?id=com.google.android.webview")); }
            })
            .setNegativeButton("Agora n\u00e3o", null).show();
    }

    private void sair(Uri u) {
        try { startActivity(new Intent(Intent.ACTION_VIEW, u)); }
        catch (ActivityNotFoundException e) { Toast.makeText(this, "Nenhum aplicativo abre este link.", Toast.LENGTH_LONG).show(); }
    }

    @Override public void onBackPressed() {
        if (tela == null) { super.onBackPressed(); return; }
        tela.evaluateJavascript("(function(){var d=document.querySelector('dialog[open]');if(d){d.close();return 1}return 0})()", new ValueCallback<String>() {
            @Override public void onReceiveValue(String fechou) {
                if ("1".equals(fechou)) return;
                if (tela != null && tela.canGoBack()) tela.goBack(); else finish();
            }
        });
    }

    @Override protected void onPause() { super.onPause(); if (tela != null) tela.onPause(); }
    @Override protected void onResume() { super.onResume(); if (tela != null) tela.onResume(); }
    @Override protected void onDestroy() { soltar(); super.onDestroy(); }

    private void soltar() {
        if (tela == null) return;
        ViewGroup pai = (ViewGroup) tela.getParent(); if (pai != null) pai.removeView(tela);
        tela.destroy(); tela = null;
    }

    /** O que o app pede ao aparelho: so a janela de compartilhar. */
    class Aparelho {
        @JavascriptInterface public void enviar(final String texto) {
            runOnUiThread(new Runnable() { @Override public void run() {
                Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, texto);
                startActivity(Intent.createChooser(i, "Enviar"));
            } });
        }
    }

    class Cliente extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl(); if (!CASA.equals(u.getHost())) return null;
            String c = u.getPath(); c = c == null || c.length() < 2 ? "index.html" : c.substring(1);
            Map<String, String> h = new HashMap<>(); h.put("Cache-Control", "no-store");
            try {
                if (c.contains("..")) throw new IOException(c);
                String t = tipo(c); boolean texto = t.startsWith("text/") || t.endsWith("json") || t.endsWith("xml");
                return new WebResourceResponse(t, texto ? "utf-8" : null, 200, "OK", h, getAssets().open("app/" + c));
            } catch (IOException e) {
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", h, new ByteArrayInputStream(new byte[0]));
            }
        }

        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            if (CASA.equals(r.getUrl().getHost())) return false;
            sair(r.getUrl()); return true;
        }

        /** Se faltar memoria e o Android fechar o desenho 3D, abre de novo em vez de cair. */
        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { soltar(); abrir(); return true; }
    }

    static String tipo(String c) {
        String f = c.substring(c.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
        switch (f) {
            case "html": return "text/html";
            case "js": return "text/javascript";
            case "css": return "text/css";
            case "json": return "application/json";
            case "webp": return "image/webp";
            case "png": return "image/png";
            case "svg": return "image/svg+xml";
            case "woff2": return "font/woff2";
            case "txt": return "text/plain";
            default: return "application/octet-stream";
        }
    }
}
