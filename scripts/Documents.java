package tr.izmir.halpazar;

import android.app.Activity;
import android.content.Intent;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

@CapacitorPlugin(name="Documents")
public class Documents extends Plugin {
    private WebView printView;
    @PluginMethod public void save(PluginCall call) {
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE).setType(call.getString("type","text/plain"))
            .putExtra(Intent.EXTRA_TITLE,call.getString("name","dosya.txt"));
        startActivityForResult(call,intent,"saveResult");
    }
    @ActivityCallback private void saveResult(PluginCall call,ActivityResult result) {
        if (call==null) return;
        if (result.getResultCode()!=Activity.RESULT_OK || result.getData()==null){call.reject("İptal edildi");return;}
        try(OutputStream out=getContext().getContentResolver().openOutputStream(result.getData().getData())){
            if("image/jpeg".equals(call.getString("type")))out.write(android.util.Base64.decode(call.getString("content",""),android.util.Base64.DEFAULT)); else out.write(call.getString("content","").getBytes(StandardCharsets.UTF_8));
            call.resolve();
        }catch(Exception e){call.reject("Kaydedilemedi");}
    }
    @PluginMethod public void share(PluginCall call) {
        Intent send=new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT,call.getString("content",""));
        getActivity().startActivity(Intent.createChooser(send,"Paylaş"));
        call.resolve();
    }
    @PluginMethod public void print(PluginCall call) {
        getActivity().runOnUiThread(()->{
            printView=new WebView(getActivity());
            printView.setWebViewClient(new WebViewClient(){
                @Override public void onPageFinished(WebView v,String url){
                    PrintManager pm=(PrintManager)getActivity().getSystemService(Activity.PRINT_SERVICE);
                    pm.print("İZPA",v.createPrintDocumentAdapter("Rapor"),new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build());
                    printView=null;
                    call.resolve();
                }
            });
            printView.loadDataWithBaseURL(null,"<meta charset='utf-8'><pre style='white-space:pre-wrap;overflow-wrap:anywhere;font:11pt/1.45 sans-serif;margin:24pt'>"+android.text.Html.escapeHtml(call.getString("content","")).replace("&#10;","<br>")+"</pre>","text/html","UTF-8",null);
        });
    }
}
