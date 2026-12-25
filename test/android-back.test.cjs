'use strict';
// Android geri: Java ile JavaScript birbirini adla bulur; ad tutmazsa hata çıkmaz, geri tuşu sessizce bozulur.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const java = 'android/app/src/main/java/com/savrul/oyun/';
const plugin = read(java + 'SavrulBackPlugin.java'), game = read('www/game.js');

test('the native plugin is registered before the web page loads', () => {
  const main = read(java + 'MainActivity.java');
  assert.ok(main.indexOf('registerPlugin(SavrulBackPlugin.class)') > 0);
  assert.ok(main.indexOf('registerPlugin(SavrulBackPlugin.class)') < main.indexOf('super.onCreate('));
});

test('names used on both sides match', () => {
  const name = /@CapacitorPlugin\(name = "(\w+)"\)/.exec(plugin)[1];
  assert.ok(game.includes('Capacitor?.Plugins?.' + name + ';'));
  assert.match(plugin, /@PluginMethod\s+public void play\(PluginCall call\)/);
  assert.match(plugin, /call\.getBoolean\("on", false\)/);
  assert.match(game, /edge\.play\(\{on:now\}\)/);
  assert.ok(plugin.includes('window.SavrulBack&&window.SavrulBack()'));
  assert.ok(game.includes('window.SavrulBack=()=>{'));
});
