package com.savrul.oyun;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(SavrulBackPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
