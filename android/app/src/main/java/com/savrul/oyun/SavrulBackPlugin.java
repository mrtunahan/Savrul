package com.savrul.oyun;

import android.graphics.Rect;
import android.view.View;
import androidx.activity.OnBackPressedCallback;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.Arrays;
import java.util.Collections;

/**
 * Android'in geri tuşu ve kenardan geri hareketi.
 * Geri: ne yapılacağına oyun karar verir (www/game.js, window.SavrulBack). Oyun "false" derse
 * (ana menü ya da henüz yüklenmemiş sayfa) uygulama kapanmadan arka plana geçer.
 * Maçta: hareket kolu ekranın kenarında olduğu için kenardan çekiş geri sayılmaz.
 * Gezinme çubuğu açılışta gizlenir: Android ilk gizleyişte bir kez "tam ekran" bilgisi gösterir,
 * maç başında gizlenseydi bu pencere maçın üstüne çıkardı.
 */
@CapacitorPlugin(name = "SavrulBack")
public class SavrulBackPlugin extends Plugin {

    // Sistemin kenarda dinlediği şerit en geniş ayarda bile bundan dardır.
    private static final int EDGE_DP = 48;
    private boolean playing;

    static boolean shouldBackground(String handled) {
        return !"true".equals(handled);
    }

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
                                if (shouldBackground(handled)) getActivity().moveTaskToBack(true);
                            });
                    }
                }
            );
        decor().addOnLayoutChangeListener((v, l, t, r, b, ol, ot, or, ob) -> guardEdges());
        getActivity().runOnUiThread(() -> bars().hide(WindowInsetsCompat.Type.navigationBars()));
    }

    /** Maç başlarken {on:true}, maç durunca {on:false}. */
    @PluginMethod
    public void play(PluginCall call) {
        boolean on = Boolean.TRUE.equals(call.getBoolean("on", false));
        getActivity().runOnUiThread(() -> {
            playing = on;
            // Maçta çubuk yalnız kısa süre görünüp kaybolur. Android kenar korumasını 200dp ile sınırlar;
            // sınır yalnız çubuk bu ayarla gizliyken kalkar. Menülerde tek çekiş geri gider.
            bars().setSystemBarsBehavior(
                on
                    ? WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
                    : WindowInsetsControllerCompat.BEHAVIOR_DEFAULT
            );
            if (on) bars().hide(WindowInsetsCompat.Type.navigationBars());
            guardEdges();
            call.resolve();
        });
    }

    private WindowInsetsControllerCompat bars() {
        return WindowCompat.getInsetsController(getActivity().getWindow(), decor());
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
            playing ? Arrays.asList(new Rect(0, 0, edge, h), new Rect(w - edge, 0, w, h)) : Collections.emptyList()
        );
    }
}
