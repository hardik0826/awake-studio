/* ════════════════════════════════════════════════════════════════
   js/config/sound-config.js — SOUND CUSTOMIZE KARO
   ════════════════════════════════════════════════════════════════ */
window.AWAKE_SOUND_CONFIG = {
  enabled: true,
  preloaderTick:     { enabled:true, volume:0.055, startPitch:200, endPitch:800, duration:0.04, everyNNumbers:3 },
  preloaderComplete: { enabled:true, volume:0.13,  notes:[523,659,784], noteGap:0.09 },
  counterTick:       { enabled:true, volume:0.07,  pitch:180, duration:0.05, waveType:'square' },
  scroll:            { enabled:true, volume:0.04,  throttleMs:120, filterHz:2800 },
  click:             { enabled:true, noiseVolume:0.28, toneVolume:0.14, startPitch:820, endPitch:180, duration:0.13 },
  hover:             { enabled:true, volume:0.025, pitch:1400, endPitch:900, duration:0.04 },
  tabSwitch:         { enabled:true, volume:0.09,  startPitch:400, endPitch:900, duration:0.16 },
  modalOpen:         { enabled:true, volume:0.10,  notes:[500,750], noteGap:0.08 },
  success:           { enabled:true, volume:0.12,  notes:[523,659,784,1047], noteGap:0.08 },
  swoosh:            { enabled:true, noiseVolume:0.28, bassVolume:0.22, duration:0.5, bassStart:60, bassEnd:350 },
  intro:             { enabled:true, volume:0.15 },
};

/* ── PRESETS (// hatao to activate) ──────────────────── */
// SUBTLE:  window.AWAKE_SOUND_CONFIG.click.noiseVolume=0.12; window.AWAKE_SOUND_CONFIG.click.toneVolume=0.06;
// PUNCHY:  window.AWAKE_SOUND_CONFIG.click.noiseVolume=0.45; window.AWAKE_SOUND_CONFIG.click.toneVolume=0.22;
// MUTE ALL: window.AWAKE_SOUND_CONFIG.enabled=false;
