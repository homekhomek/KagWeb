export function initInput(state) {
  // Initialize default values to prevent undefined errors
  state.inputs.mouseX = 0;
  state.inputs.mouseY = 0;
  state.inputs.mouse1 = false;
  state.inputs.mouse2 = false;

  // --- Keyboard Listeners ---
  window.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "a") state.inputs.left = true;
    if (e.key === "ArrowRight" || e.key === "d") state.inputs.right = true;
    if (e.key === "ArrowUp" || e.key === "w") state.inputs.up = true;
  });

  window.addEventListener("keyup", (e) => {
    if (e.key === "ArrowLeft" || e.key === "a") state.inputs.left = false;
    if (e.key === "ArrowRight" || e.key === "d") state.inputs.right = false;
    if (e.key === "ArrowUp" || e.key === "w") state.inputs.up = false;
  });

  // --- Mouse Listeners ---
  // We need the canvas bounds to calculate relative position
  const canvas = state.canvas;

  window.addEventListener("mousemove", (e) => {
    const rect = canvas.getBoundingClientRect();
    // Calculate position relative to canvas
    // We stick to Integers for network efficiency
    state.inputs.mouseX = Math.round(e.clientX - rect.left);
    state.inputs.mouseY = Math.round(e.clientY - rect.top);
  });

  window.addEventListener("mousedown", (e) => {
    if (e.button === 0) state.inputs.mouse1 = true; // Left Click
    if (e.button === 2) state.inputs.mouse2 = true; // Right Click
  });

  window.addEventListener("mouseup", (e) => {
    if (e.button === 0) state.inputs.mouse1 = false;
    if (e.button === 2) state.inputs.mouse2 = false;
  });

  // Prevent default context menu on right click
  window.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    return false;
  });
}

export function startInputLoop(state) {
  setInterval(() => {
    if (!state.ws || state.ws.readyState !== WebSocket.OPEN) return;

    // --- 1. Bitmask (Buttons) ---
    // 1 = Left, 2 = Right, 4 = Up, 8 = Mouse1, 16 = Mouse2
    let mask = 0;
    if (state.inputs.left) mask |= 1;
    if (state.inputs.right) mask |= 2;
    if (state.inputs.up) mask |= 4;
    if (state.inputs.mouse1) mask |= 8;
    if (state.inputs.mouse2) mask |= 16;

    // --- 2. Construct Packet (5 Bytes) ---
    // Byte 0: Mask
    // Byte 1-2: MouseX (Uint16)
    // Byte 3-4: MouseY (Uint16)
    const buffer = new ArrayBuffer(5);
    const view = new DataView(buffer);

    view.setUint8(0, mask);
    // Use Little Endian (true) for network standard usually, or match server
    view.setUint16(1, state.inputs.mouseX, true);
    view.setUint16(3, state.inputs.mouseY, true);

    state.ws.send(buffer);
  }, 1000 / 30);
}
