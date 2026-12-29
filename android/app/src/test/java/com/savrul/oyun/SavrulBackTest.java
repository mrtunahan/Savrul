package com.savrul.oyun;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public class SavrulBackTest {
    @Test
    public void gameHandlesBackBeforeAndroid() {
        assertFalse(SavrulBackPlugin.shouldBackground("true"));
        assertTrue(SavrulBackPlugin.shouldBackground("false"));
        assertTrue(SavrulBackPlugin.shouldBackground("null"));
        assertTrue(SavrulBackPlugin.shouldBackground(null));
    }
}
