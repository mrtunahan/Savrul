package com.savrul.oyun;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;

import android.content.Context;
import android.content.Intent;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import org.junit.Test;
import org.junit.runner.RunWith;

@RunWith(AndroidJUnit4.class)
public class SavrulAppTest {
    @Test
    public void launcherOpensSavrul() {
        Context app = InstrumentationRegistry.getInstrumentation().getTargetContext();
        assertEquals("com.savrul.oyun", app.getPackageName());
        Intent launch = app.getPackageManager().getLaunchIntentForPackage(app.getPackageName());
        assertNotNull(launch);
        assertNotNull(launch.getComponent());
        assertEquals(MainActivity.class.getName(), launch.getComponent().getClassName());
    }
}
