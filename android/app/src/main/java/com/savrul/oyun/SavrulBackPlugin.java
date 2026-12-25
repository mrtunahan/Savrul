package com.savrul.oyun;

import android.graphics.Rect;
import android.view.View;
import android.view.Window;
import androidx.activity.OnBackPressedCallback;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.List;

/**
 * Android'in geri tuşu ve kenardan geri hareketi.
 * Geri: ne yapılacağına oyun karar verir (www/game.js, window.SavrulBack). Oyun "false" derse
 * (ana menü ya da henüz yüklenmemiş sayfa) uygulama kapanmadan arka plana geçer.
 * Maçta: hareket kolu ekranın kenarında olduğu için kenardan çekiş geri sayılmaz.
 */
@CapacitorPlugin(name = "SavrulBack")
public class SavrulBackPlugin extends Plugin {

    // Sistemin kenarda dinlediği şerit en geniş ayarda bile bundan dardır.
    private static final int EDGE_DP = 48;
    private boolean playing;

    @Override
    public void load() {
        getActivity()
            .getOnBackPressedDispatcher()
            .addCallback(
                getActivity(),
                new OnBackPressedCallback(true) {
                    @Override
                    public void handleOnBackPressed() {
                        bridge
                            .getWebView()
                            .evaluateJavascript("!!(window.SavrulBack&&window.SavrulBack())", handled -> {
                                if (!"true".equals(handled)) getActivity().moveTaskToBack(true);
                            });
                    }
                }
            );
        decor().addOnLayoutChangeListener((v, l, t, r, b, ol, ot, or, ob) -> guardEdges());
    }

    /** Maç başlarken {on:true}, maç durunca {on:false}. */
    @PluginMethod
    public void play(PluginCall call) {
        boolean on = Boolean.TRUE.equals(call.getBoolean("on", false));
        getActivity().runOnUiThread(() -> {
            playing = on;
            Window window = getActivity().getWindow();
            WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(window, decor());
            // Android kenar korumasını 200dp ile sınırlar; sınır, gezinme çubuğu böyle gizliyken kalkar.
            bars.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            if (on) bars.hide(WindowInsetsCompat.Type.navigationBars());
            else bars.show(WindowInsetsCompat.Type.navigationBars());
            guardEdges();
            call.resolve();
        });
    }

    private View decor() {
        return getActivity().getWindow().getDecorView();
    }

    private void guardEdges() {
        View view = decor();
        int w = view.getWidth(), h = view.getHeight();
        int edge = Math.round(EDGE_DP * view.getResources().getDisplayMetrics().density);
        ViewCompat.setSystemGestureExclusionRects(
            view,
            playing ? List.of(new Rect(0, 0, edge, h), new Rect(w - edge, 0, w, h)) : List.of()
        );
    }
}
