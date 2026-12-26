/**
 * Settings Modal Gamepad Polling & Live Tester Helpers (BL-136, ADR-007)
 */

export function startGamepadPolling(modalInstance) {
  if (typeof window === 'undefined' || typeof requestAnimationFrame === 'undefined') return;
  modalInstance._stopGamepadPolling();
  const poll = () => {
    if (!modalInstance.isOpen) return;
    modalInstance._updateGamepadStatus();
    modalInstance._gamepadRafId = requestAnimationFrame(poll);
  };
  modalInstance._gamepadRafId = requestAnimationFrame(poll);
}


export function stopGamepadPolling(modalInstance) {
  if (modalInstance._gamepadRafId && typeof cancelAnimationFrame !== 'undefined') {
    cancelAnimationFrame(modalInstance._gamepadRafId);
    modalInstance._gamepadRafId = null;
  }
}


export function updateGamepadStatus(modalInstance) {
  if (!modalInstance.modalEl) return;

  const gamepads = (typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function')
    ? navigator.getGamepads()
    : [];
  let activePad = null;
  for (let i = 0; i < gamepads.length; i++) {
    if (gamepads[i] && gamepads[i].connected) {
      activePad = gamepads[i];
      break;
    }
  }

  const badge = modalInstance.modalEl.querySelector('#gamepad-connection-badge');
  const banner = modalInstance.modalEl.querySelector('#gamepad-info-banner');
  const monitor = modalInstance.modalEl.querySelector('#gamepad-live-monitor');
  const activeBtnsEl = modalInstance.modalEl.querySelector('#gamepad-active-btns');
  const activeAxesEl = modalInstance.modalEl.querySelector('#gamepad-active-axes');

  if (!activePad) {
    if (badge) {
      badge.textContent = 'No Gamepad';
      badge.style.background = 'rgba(148, 163, 184, 0.15)';
      badge.style.color = 'var(--text-muted)';
    }
    if (banner) {
      banner.textContent = 'Connect any standard controller (Xbox, PlayStation, Generic USB/Bluetooth) and press any button.';
    }
    if (monitor) {
      monitor.style.display = 'none';
    }
    modalInstance._clearGamepadHighlights();
    return;
  }

  // Active gamepad connected
  if (badge) {
    badge.textContent = `Connected (#${activePad.index})`;
    badge.style.background = 'rgba(16, 185, 129, 0.2)';
    badge.style.color = 'var(--emerald, #10b981)';
  }
  if (banner) {
    banner.textContent = `🎮 ${activePad.id || 'Standard Gamepad'} (${activePad.buttons?.length || 0} buttons, ${activePad.axes?.length || 0} axes)`;
  }
  if (monitor) {
    monitor.style.display = 'flex';
  }

  const pressedButtonIndices = [];
  const btnMap = {
    0: 'gp-btn-a',
    1: 'gp-btn-b',
    2: 'gp-btn-x',
    4: 'gp-btn-lb',
    5: 'gp-btn-rb',
    8: 'gp-btn-select',
    9: 'gp-btn-start',
  };

  // D-Pad buttons
  const isDpad = activePad.buttons && (
    activePad.buttons[12]?.pressed ||
    activePad.buttons[13]?.pressed ||
    activePad.buttons[14]?.pressed ||
    activePad.buttons[15]?.pressed
  );

  // Sticks
  const ax0 = activePad.axes?.[0] || 0;
  const ax1 = activePad.axes?.[1] || 0;
  const isStickMoved = Math.abs(ax0) > 0.25 || Math.abs(ax1) > 0.25;

  // Highlight stick/dpad
  const stickEl = modalInstance.modalEl.querySelector('#gp-btn-stick');
  if (stickEl) {
    modalInstance._setHighlight(stickEl, isStickMoved || isDpad);
  }

  // Highlight action buttons
  for (const [btnIndex, elId] of Object.entries(btnMap)) {
    const idx = Number(btnIndex);
    const isPressed = !!activePad.buttons?.[idx]?.pressed;
    const el = modalInstance.modalEl.querySelector(`#${elId}`);
    if (el) {
      modalInstance._setHighlight(el, isPressed);
    }
    if (isPressed) {
      pressedButtonIndices.push(`B${idx}`);
    }
  }

  if (activeBtnsEl) {
    activeBtnsEl.textContent = pressedButtonIndices.length > 0
      ? `Pressed: ${pressedButtonIndices.join(', ')}`
      : 'Pressed: None';
  }
  if (activeAxesEl) {
    activeAxesEl.textContent = `Stick: (${ax0.toFixed(2)}, ${ax1.toFixed(2)})`;
  }
}


export function setGamepadHighlight(modalInstance, el, active) {
  if (!el) return;
  if (active) {
    el.style.background = 'rgba(56, 189, 248, 0.25)';
    el.style.borderColor = 'var(--accent, #38bdf8)';
    el.style.color = '#ffffff';
    el.style.fontWeight = '700';
  } else {
    el.style.background = 'rgba(255, 255, 255, 0.03)';
    el.style.borderColor = 'rgba(255, 255, 255, 0.08)';
    el.style.color = '';
    el.style.fontWeight = '';
  }
}


export function clearGamepadHighlights(modalInstance) {
  if (!modalInstance.modalEl) return;
  const indicators = modalInstance.modalEl.querySelectorAll ? modalInstance.modalEl.querySelectorAll('.gp-indicator') : [];
  if (indicators && indicators.length > 0) {
    indicators.forEach(el => modalInstance._setHighlight(el, false));
  } else {
    const ids = ['gp-btn-stick', 'gp-btn-a', 'gp-btn-b', 'gp-btn-x', 'gp-btn-lb', 'gp-btn-rb', 'gp-btn-select', 'gp-btn-start'];
    for (const id of ids) {
      const el = modalInstance.modalEl.querySelector(`#${id}`);
      if (el) modalInstance._setHighlight(el, false);
    }
  }
}
