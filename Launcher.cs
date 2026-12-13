using System;
using System.IO;
using System.Net;
using System.Diagnostics;
using System.Threading;
using System.Windows.Forms;

class Launcher {
    const string Link="http://127.0.0.1:47925/";
    static bool Ready() {
        try {
            var r=(HttpWebRequest)WebRequest.Create(Link);
            r.Proxy=null; r.Timeout=6000;
            using(var reply=r.GetResponse())
            using(var reader=new StreamReader(reply.GetResponseStream()))
                return reader.ReadToEnd().Contains("Rinkside");
        }catch{return false;}
    }
    [STAThread]
    static void Main(){
        try{
            if(!Ready()){
                var dir=AppDomain.CurrentDomain.BaseDirectory;
                string node=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile),@".cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe");
                var info=new ProcessStartInfo(node,"connect.cjs");
                info.WorkingDirectory=dir; info.UseShellExecute=false; info.CreateNoWindow=true;
                var p=Process.Start(info);
                Thread.Sleep(650);
                if(!Ready() && !Ready())throw new Exception("The MacBook is unavailable. Check that Pair Recorder is running in Server Hub, then reopen this shortcut.");
            }
            Process.Start(new ProcessStartInfo(Link){UseShellExecute=true});
        }catch(Exception e){MessageBox.Show(e.Message,"Rinkside",MessageBoxButtons.OK,MessageBoxIcon.Warning);}
    }
}
