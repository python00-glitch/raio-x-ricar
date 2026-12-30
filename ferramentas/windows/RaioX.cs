// Raio-X RiCar para Windows: guarda o app inteiro dentro do .exe e o mostra numa janela própria do Edge (ou do Chrome).
// Tudo é servido só para este computador (127.0.0.1); nada sai para a internet.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Net;
using System.Net.Sockets;
using System.Reflection;
using System.Text;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Win32;
[assembly: AssemblyTitle("Raio-X RiCar")]
[assembly: AssemblyProduct("Raio-X RiCar")]
[assembly: AssemblyCompany("RiCar Acessórios Automotivos")]
[assembly: AssemblyVersion("1.0.0.0")]

static class RaioX {
    const string MARCA = "raio-x-ricar"; static readonly int[] PORTAS = { 47831, 47832, 47833 };       // porta fixa: é ela que mantém o carro salvo
    static readonly Dictionary<string, byte[]> cofre = new Dictionary<string, byte[]>(); static ZipArchive zip;

    [STAThread] static void Main(string[] a) {
        try {
            zip = new ZipArchive(Assembly.GetExecutingAssembly().GetManifestResourceStream("app.zip"), ZipArchiveMode.Read);
            int porta = 0; bool minha = false;
            foreach (int p in PORTAS) { if (Ouvir(p)) { porta = p; minha = true; break; } if (SouEu(p)) { porta = p; break; } }
            if (porta == 0) throw new Exception("As portas usadas pelo app estão ocupadas por outro programa.");
            if (a.Length > 0 && a[0] == "--servir") { Thread.Sleep(Timeout.Infinite); return; }            // só para teste
            string nav = Navegador(), url = "http://localhost:" + porta + "/index.html"; string perfil = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Raio-X RiCar");
            if (nav == null) { Process.Start(url); if (minha) { MessageBox.Show("O Raio-X está aberto no seu navegador.\n\nClique em OK quando terminar de usar.", "Raio-X RiCar"); } return; }
            Process j = Process.Start(new ProcessStartInfo(nav, "--app=" + url + " --user-data-dir=\"" + perfil + "\" --window-size=1200,800 --no-first-run --no-default-browser-check --disable-background-mode --disable-sync") { UseShellExecute = false });
            if (minha) j.WaitForExit();
        } catch (Exception e) { MessageBox.Show("Não foi possível abrir o Raio-X.\n\n" + e.Message, "Raio-X RiCar", MessageBoxButtons.OK, MessageBoxIcon.Warning); }
    }

    static string Navegador() {
        foreach (string n in new[] { "msedge.exe", "chrome.exe" })
            foreach (RegistryKey r in new[] { Registry.CurrentUser, Registry.LocalMachine })
                using (RegistryKey k = r.OpenSubKey(@"Software\Microsoft\Windows\CurrentVersion\App Paths\" + n)) { string c = k == null ? null : k.GetValue(null) as string; if (c != null && File.Exists(c.Trim('"'))) return c.Trim('"'); }
        return null;
    }

    static bool SouEu(int p) {
        try { HttpWebRequest r = (HttpWebRequest)WebRequest.Create("http://127.0.0.1:" + p + "/quem-e"); r.Timeout = 1500; r.Proxy = null; using (StreamReader s = new StreamReader(r.GetResponse().GetResponseStream())) return s.ReadToEnd() == MARCA; } catch { return false; }
    }

    static bool Ouvir(int p) {
        TcpListener l = new TcpListener(IPAddress.Loopback, p); l.ExclusiveAddressUse = true; try { l.Start(200); } catch (SocketException) { return false; }
        Thread t = new Thread(() => { while (true) { TcpClient c; try { c = l.AcceptTcpClient(); } catch { return; } ThreadPool.QueueUserWorkItem(x => { using (c) try { Atender(c); } catch { } }); } }); t.IsBackground = true; t.Start(); ThreadPool.SetMinThreads(32, 32); return true;
    }

    static void Atender(TcpClient c) {
        c.ReceiveTimeout = c.SendTimeout = 20000; c.NoDelay = true; NetworkStream s = c.GetStream(); StreamReader r = new StreamReader(s, Encoding.ASCII);
        while (true) {
            string l = r.ReadLine(); if (string.IsNullOrEmpty(l)) return; string[] q = l.Split(' '); string h, casa = ""; bool fecha = false;
            while (!string.IsNullOrEmpty(h = r.ReadLine())) { if (h.StartsWith("Host:", StringComparison.OrdinalIgnoreCase)) casa = h.Substring(5).Trim(); if (h.StartsWith("Connection:", StringComparison.OrdinalIgnoreCase) && h.IndexOf("close", StringComparison.OrdinalIgnoreCase) > 0) fecha = true; }
            bool daqui = casa.StartsWith("localhost:") || casa.StartsWith("127.0.0.1:"); string p = q.Length > 1 ? Uri.UnescapeDataString(q[1].Split('?')[0]).TrimStart('/') : ""; if (p == "") p = "index.html";
            byte[] d = !daqui || (q[0] != "GET" && q[0] != "HEAD") ? null : p == "quem-e" ? Encoding.ASCII.GetBytes(MARCA) : Ler(p);
            byte[] cab = Encoding.ASCII.GetBytes("HTTP/1.1 " + (d == null ? "404 Not Found" : "200 OK") + "\r\nContent-Type: " + Tipo(p) + "\r\nContent-Length: " + (d == null ? 0 : d.Length) + "\r\nCache-Control: no-cache\r\nX-Content-Type-Options: nosniff\r\nConnection: " + (fecha ? "close" : "keep-alive") + "\r\n\r\n");
            s.Write(cab, 0, cab.Length); if (d != null && q[0] == "GET") s.Write(d, 0, d.Length); if (fecha) return;
        }
    }

    static byte[] Ler(string p) {
        lock (cofre) {
            byte[] d; if (cofre.TryGetValue(p, out d)) return d; ZipArchiveEntry e = zip.GetEntry(p); if (e == null) return null;
            using (Stream s = e.Open()) using (MemoryStream m = new MemoryStream((int)e.Length)) { s.CopyTo(m); d = m.ToArray(); }
            if (!p.StartsWith("img/cat/") && !p.StartsWith("modelos/")) cofre[p] = d; return d;
        }
    }

    static string Tipo(string p) {
        switch (Path.GetExtension(p).ToLowerInvariant()) {
            case ".html": return "text/html; charset=utf-8"; case ".js": return "text/javascript; charset=utf-8"; case ".css": return "text/css; charset=utf-8"; case ".json": return "application/json; charset=utf-8";
            case ".webp": return "image/webp"; case ".png": return "image/png"; case ".svg": return "image/svg+xml"; case ".woff2": return "font/woff2"; case ".txt": return "text/plain; charset=utf-8"; default: return "application/octet-stream";
        }
    }
}
