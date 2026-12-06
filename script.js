"use strict";
(function () {
  var MAX_DIGITS = 15;
  var SYMBOL = { "+": "+", "-": "−", "*": "×", "/": "÷" };
  var displayEl = document.getElementById("display");
  var historyEl = document.getElementById("history");
  var form = document.getElementById("calc");

  var state;
  function reset() {
    state = { current: "0", prev: null, op: null, fresh: false, error: false };
  }
  reset();

  // Round away floating-point noise (0.1 + 0.2 -> 0.3)
  function tidy(n) { return String(parseFloat(n.toPrecision(12))); }

  function format(str) {
    if (str === "" || str === "-") return str || "0";
    var neg = str.charAt(0) === "-";
    var s = neg ? str.slice(1) : str;
    if (/e/i.test(s)) return str;
    var parts = s.split(".");
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return (neg ? "-" : "") + parts.join(".");
  }

  function render() {
    displayEl.classList.toggle("error", state.error);
    displayEl.value = state.error ? state.error : format(state.current);
    historyEl.textContent = state.op && state.prev !== null
      ? format(state.prev) + " " + SYMBOL[state.op] + (state.fresh ? "" : "") : "";
    var ops = document.querySelectorAll("[data-op]");
    for (var i = 0; i < ops.length; i++) {
      ops[i].classList.toggle("active", state.op === ops[i].dataset.op && state.fresh);
    }
  }

  function fail(msg) { reset(); state.error = msg; render(); }

  function compute(a, op, b) {
    a = parseFloat(a); b = parseFloat(b);
    if (isNaN(a) || isNaN(b)) return null;
    switch (op) {
      case "+": return a + b;
      case "-": return a - b;
      case "*": return a * b;
      case "/": return b === 0 ? "DIV0" : a / b;
    }
    return null;
  }

  function guard(result) {
    if (result === "DIV0") { fail("Cannot divide by 0"); return null; }
    if (result === null || !isFinite(result)) { fail("Invalid input"); return null; }
    return tidy(result);
  }

  function inputDigit(d) {
    if (state.error) reset();
    if (state.fresh) { state.current = "0"; state.fresh = false; }
    var digits = state.current.replace(/[-.]/g, "").length;
    if (digits >= MAX_DIGITS) return render();          // validation: length limit
    state.current = state.current === "0" ? d : state.current + d;
    render();
  }

  function inputDot() {
    if (state.error) reset();
    if (state.fresh) { state.current = "0"; state.fresh = false; }
    if (state.current.indexOf(".") === -1) state.current += ".";   // validation: one dot only
    render();
  }

  function chooseOp(op) {
    if (state.error) return;
    if (state.op && !state.fresh) {                      // chain: 2 + 3 + ...
      var r = guard(compute(state.prev, state.op, state.current));
      if (r === null) return;
      state.prev = r; state.current = r;
    } else if (!state.op) {
      state.prev = state.current;
    }
    state.op = op; state.fresh = true;
    render();
  }

  function equals() {
    if (state.error || !state.op) return;
    var left = state.prev, right = state.current, op = state.op;
    var r = guard(compute(left, op, right));
    if (r === null) return;
    reset();
    state.current = r; state.fresh = true;
    render();
    historyEl.textContent = format(left) + " " + SYMBOL[op] + " " + format(right) + " =";
  }

  function percent() {
    if (state.error) return;
    var cur = parseFloat(state.current);
    if (isNaN(cur)) return;
    // With an operator pending, 200 + 10% means 10% of 200; otherwise value / 100
    var v = state.op && state.prev !== null ? parseFloat(state.prev) * cur / 100 : cur / 100;
    state.current = tidy(v); state.fresh = false;
    render();
  }

  function clearEntry() { if (state.error) return reset(), render(); state.current = "0"; state.fresh = false; render(); }
  function allClear() { reset(); render(); }

  function backspace() {
    if (state.error) return allClear();
    if (state.fresh) return;
    state.current = state.current.length > 1 ? state.current.slice(0, -1) : "0";
    if (state.current === "-") state.current = "0";
    render();
  }

  // ---- Event handling: clicks (event delegation) ----
  form.addEventListener("click", function (e) {
    var btn = e.target.closest("button");
    if (!btn) return;
    if (btn.dataset.num !== undefined) inputDigit(btn.dataset.num);
    else if (btn.dataset.op) chooseOp(btn.dataset.op);
    else switch (btn.dataset.action) {
      case "dot": inputDot(); break;
      case "ac": allClear(); break;
      case "c": clearEntry(); break;
      case "percent": percent(); break;
      case "back": backspace(); break;
    }
  });
  form.addEventListener("submit", function (e) { e.preventDefault(); equals(); });

  // ---- Event handling: keyboard ----
  document.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key;
    if (/^[0-9]$/.test(k)) inputDigit(k);
    else if (k === "." || k === ",") inputDot();
    else if (k === "+" || k === "-" || k === "*" || k === "/") chooseOp(k);
    else if (k === "%") percent();
    else if (k === "Enter" || k === "=") equals();
    else if (k === "Backspace") backspace();
    else if (k === "Escape") allClear();
    else if (k === "Delete") clearEntry();
    else return;                                         // ignore any other key
    e.preventDefault();
  });

  render();
})();
