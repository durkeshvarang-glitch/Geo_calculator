
// ==========================================
// GEO CALCULATOR - COMPLETE JAVASCRIPT
// Portrait + Landscape shared calculation engine
// ==========================================

"use strict";

// ---------- ELEMENTS ----------
const expression = document.getElementById("expression");
const result = document.getElementById("result");
const normalButtons = document.querySelectorAll("#buttons button");

const sciExpression = document.getElementById("sci-expression");
const sciResult = document.getElementById("sci-result");
const sciButtons = document.querySelectorAll("#sci-buttons button");

// ---------- SHARED STATE ----------
let normalExpression = "";
let normalCompletedExpression = "";
let normalFinished = false;
let angleMode = "DEG";
let inverseMode = false;

// ---------- DISPLAY HELPERS ----------
function formatDisplay(value) {
    return String(value)
        .replace(/\*/g, "×")
        .replace(/\//g, "÷")
        .replace(/-/g, "−");
}

function formatAnswer(number) {
    if (!Number.isFinite(number)) throw new Error("Math error");
    if (Math.abs(number) < 1e-12) number = 0;
    return Number(number.toPrecision(12)).toString();
}

function refreshDisplays() {
    showNormal();
    showScientific();
}

function getDisplayState() {
    if (normalFinished) return "finished";
    if (!normalExpression) return "empty";

    try {
        calculate(normalExpression, angleMode);
        if (endsWithOperator(normalExpression)) return "single";
        return hasBinaryOperator(normalExpression) ? "live" : "single";
    } catch {
        return "single";
    }
}

function showNormal() {
    if (!expression || !result) return;

    const state = getDisplayState();

    if (state === "finished") {
        expression.textContent = formatDisplay(normalCompletedExpression);
        result.textContent = formatDisplay(normalExpression);
        expression.style.fontSize = "26px";
        expression.style.color = "#999999";
        result.style.fontSize = "58px";
        result.style.fontWeight = "700";
        result.style.color = "#ffffff";
        return;
    }

    if (state === "empty" || state === "single") {
        expression.textContent = "";
        result.textContent = formatDisplay(normalExpression || "0");
        result.style.fontSize = "58px";
        result.style.fontWeight = "400";
        result.style.color = "#ffffff";
        return;
    }

    try {
        const answer = calculate(normalExpression, angleMode);
        expression.textContent = formatDisplay(normalExpression);
        result.textContent = formatAnswer(answer);
        expression.style.fontSize = "38px";
        expression.style.color = "#ffffff";
        result.style.fontSize = "30px";
        result.style.fontWeight = "400";
        result.style.color = "#999999";
    } catch {
        expression.textContent = "";
        result.textContent = formatDisplay(normalExpression);
    }
}

function showScientific() {
    if (!sciExpression || !sciResult) return;

    const state = getDisplayState();

    if (state === "finished") {
        sciExpression.textContent = formatDisplay(normalCompletedExpression);
        sciResult.textContent = formatDisplay(normalExpression);
        sciExpression.style.color = "#999999";
        sciResult.style.fontSize = "42px";
        sciResult.style.fontWeight = "700";
        sciResult.style.color = "#ffffff";
        return;
    }

    if (state === "empty" || state === "single") {
        sciExpression.textContent = "";
        sciResult.textContent = formatDisplay(normalExpression || "0");
        sciResult.style.fontSize = "48px";
        sciResult.style.fontWeight = "400";
        sciResult.style.color = "#ffffff";
        return;
    }

    try {
        const answer = calculate(normalExpression, angleMode);
        sciExpression.textContent = formatDisplay(normalExpression);
        sciResult.textContent = formatAnswer(answer);
        sciExpression.style.color = "#ffffff";
        sciResult.style.fontSize = "30px";
        sciResult.style.fontWeight = "400";
        sciResult.style.color = "#999999";
    } catch {
        sciExpression.textContent = "";
        sciResult.textContent = formatDisplay(normalExpression);
    }
}

// ---------- TOKENIZER ----------
function tokenize(input) {
    const regex =
        /(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?|π|pi|sqrt|asin|acos|atan|sin|cos|tan|log|ln|[a-zA-Z]+|[()+\-*/^%!]/iy;

    const tokens = [];
    let position = 0;

    while (position < input.length) {
        if (/\s/.test(input[position])) {
            position++;
            continue;
        }

        regex.lastIndex = position;
        const match = regex.exec(input);
        if (!match) throw new Error("Invalid character");
        tokens.push(match[0]);
        position = regex.lastIndex;
    }

    const output = [];

    function endsValue(token) {
        return !Number.isNaN(Number(token)) ||
            /^(π|pi|e)$/i.test(token) ||
            token === ")" || token === "!" || token === "%";
    }

    function startsValue(token) {
        return !Number.isNaN(Number(token)) ||
            /^(π|pi|e)$/i.test(token) ||
            token === "(" ||
            /^(sin|cos|tan|asin|acos|atan|log|ln|sqrt)$/i.test(token);
    }

    for (let i = 0; i < tokens.length; i++) {
        const current = tokens[i];
        const previous = output[output.length - 1];

        if (previous && endsValue(previous) && startsValue(current)) {
            output.push("*");
        }
        output.push(current);
    }

    return output;
}

// ---------- CALCULATION ENGINE ----------
function calculate(input, mode = "DEG") {
    const tokens = tokenize(input);
    if (!tokens.length) throw new Error("Empty expression");

    let position = 0;

    function peek() { return tokens[position]; }
    function take() { return tokens[position++]; }

    function match(value) {
        if (peek() === value) {
            take();
            return true;
        }
        return false;
    }

    function primary() {
        const token = take();
        if (token === undefined) throw new Error("Incomplete expression");

        let value;

        if (token === "(") {
            value = addSub();
            if (!match(")")) throw new Error("Missing bracket");
        } else if (!Number.isNaN(Number(token))) {
            value = Number(token);
        } else if (/^(π|pi)$/i.test(token)) {
            value = Math.PI;
        } else if (token.toLowerCase() === "e") {
            value = Math.E;
        } else if (/^(sin|cos|tan|asin|acos|atan|log|ln|sqrt)$/i.test(token)) {
            const name = token.toLowerCase();
            let argument;

            if (match("(")) {
                argument = addSub();
                if (!match(")")) throw new Error("Missing bracket");
            } else {
                argument = unary();
            }

            switch (name) {
                case "sin":
                    value = Math.sin(mode === "DEG" ? argument * Math.PI / 180 : argument);
                    break;
                case "cos":
                    value = Math.cos(mode === "DEG" ? argument * Math.PI / 180 : argument);
                    break;
                case "tan":
                    value = Math.tan(mode === "DEG" ? argument * Math.PI / 180 : argument);
                    break;
                case "asin":
                    value = Math.asin(argument);
                    if (mode === "DEG") value *= 180 / Math.PI;
                    break;
                case "acos":
                    value = Math.acos(argument);
                    if (mode === "DEG") value *= 180 / Math.PI;
                    break;
                case "atan":
                    value = Math.atan(argument);
                    if (mode === "DEG") value *= 180 / Math.PI;
                    break;
                case "log": value = Math.log10(argument); break;
                case "ln": value = Math.log(argument); break;
                case "sqrt": value = Math.sqrt(argument); break;
            }
        } else {
            throw new Error("Invalid value");
        }

        return value;
    }

    function postfix() {
        let value = primary();

        while (peek() === "!" || peek() === "%") {
            const operator = take();

            if (operator === "!") {
                if (value < 0 || !Number.isInteger(value) || value > 170) {
                    throw new Error("Invalid factorial");
                }
                let factorial = 1;
                for (let i = 2; i <= value; i++) factorial *= i;
                value = factorial;
            } else {
                value /= 100;
            }
        }

        return value;
    }

    function power() {
        let value = postfix();
        if (match("^")) value = Math.pow(value, unary());
        return value;
    }

    function unary() {
        if (match("+")) return unary();
        if (match("-")) return -unary();
        return power();
    }

    function multiplyDivide() {
        let value = unary();

        while (peek() === "*" || peek() === "/") {
            const operator = take();
            const next = unary();
            value = operator === "*" ? value * next : value / next;
        }
        return value;
    }

    function addSub() {
        let value = multiplyDivide();

        while (peek() === "+" || peek() === "-") {
            const operator = take();
            const next = multiplyDivide();
            value = operator === "+" ? value + next : value - next;
        }
        return value;
    }

    const answer = addSub();
    if (position !== tokens.length) throw new Error("Invalid expression");
    if (!Number.isFinite(answer)) throw new Error("Math error");
    return answer;
}

// ---------- EXPRESSION CHECKS ----------
function hasBinaryOperator(text) {
    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        if (!"+-*/^".includes(char)) continue;

        const previous = text[i - 1];
        if (i === 0 || previous === "(" || "+-*/^".includes(previous)) continue;
        return true;
    }
    return false;
}

function endsWithOperator(text) {
    return /[+*/^]$/.test(text) ||
        (text.endsWith("-") && text.length > 1);
}

// ---------- CLEAR / INPUT ----------
function clearCalculator() {
    normalExpression = "";
    normalCompletedExpression = "";
    normalFinished = false;
    inverseMode = false;
    refreshDisplays();
}

function addNormalInput(value) {
    if (normalFinished) {
        if (/^[0-9.]$/.test(value) || value === "00") normalExpression = "";
        normalCompletedExpression = "";
        normalFinished = false;
    }

    if (!normalExpression) {
        if (value === "-") normalExpression = "-";
        else if (value === "%") normalExpression = "%";
        else if (value === ".") normalExpression = "0.";
        else if (/^[0-9]$/.test(value)) normalExpression = value;
        else if (value === "00") return;
        else {
            refreshDisplays();
            return;
        }
        refreshDisplays();
        return;
    }

    if (normalExpression === "%" && /^[0-9.]$/.test(value)) {
        normalExpression = value + "%";
        refreshDisplays();
        return;
    }

    if (normalExpression === "%" && value === "00") {
        normalExpression = "0%";
        refreshDisplays();
        return;
    }

    if (normalExpression === "-") {
        if (/^[0-9]$/.test(value)) normalExpression += value;
        else if (value === "00") normalExpression += "0";
        else if (value === ".") normalExpression += "0.";
        else return;
        refreshDisplays();
        return;
    }

    const last = normalExpression.slice(-1);

    if (value === ".") {
        const currentNumber = normalExpression.match(/[0-9.]+$/);
        if (currentNumber && currentNumber[0].includes(".")) return;

        if (/[0-9]$/.test(normalExpression)) normalExpression += ".";
        else if (/[+*/^(]$/.test(normalExpression) || last === "-") normalExpression += "0.";

        refreshDisplays();
        return;
    }

    if (/^[0-9]$/.test(value) && last === ")") {
        normalExpression += "*" + value;
        refreshDisplays();
        return;
    }

    if (value === "00") {
        if (/[0-9.]$/.test(normalExpression)) normalExpression += "00";
        else if (last === ")") normalExpression += "*00";
        refreshDisplays();
        return;
    }

    if (value === "%") {
        if (/[0-9)!πe]$/i.test(normalExpression) && !normalExpression.endsWith("%")) {
            normalExpression += "%";
        }
        refreshDisplays();
        return;
    }

    if (["+", "*", "/", "^", "-"].includes(value)) {
        if (last === "(") {
            if (value === "-") normalExpression += "-";
            refreshDisplays();
            return;
        }

        if (/[+*/^]$/.test(normalExpression)) {
            if (value === "-") normalExpression += "-";
            refreshDisplays();
            return;
        }

        if (last === "-") {
            refreshDisplays();
            return;
        }

        if (/[0-9)!%πe]$/i.test(normalExpression)) normalExpression += value;
        refreshDisplays();
        return;
    }

    if (/^[0-9]$/.test(value)) normalExpression += value;
    refreshDisplays();
}

function addScientificText(value) {
    if (normalFinished) {
        normalExpression = "";
        normalCompletedExpression = "";
        normalFinished = false;
    }

    const last = normalExpression.slice(-1);

    if ((value === "π" || value === "e" || value.includes("(")) &&
        /[0-9.)πe]$/i.test(last)) {
        normalExpression += "*";
    }

    if (value === "!" && !/[0-9)!πe]$/i.test(normalExpression)) return;

    normalExpression += value;
    refreshDisplays();
}

function finishCalculation() {
    if (!normalExpression.trim() || normalFinished) return;

    if (/^-?(?:\d+\.?\d*|\.\d+)$/.test(normalExpression)) return;

    try {
        const answer = calculate(normalExpression, angleMode);
        normalCompletedExpression = normalExpression;
        normalExpression = formatAnswer(answer);
        normalFinished = true;
        refreshDisplays();
    } catch (error) {
        console.warn("Calculation error:", error.message);
    }
}

// ---------- GST ----------
function applyGST(id) {
    if (!normalExpression.trim() || normalExpression === "-") return;

    let amount;
    try {
        amount = calculate(normalExpression, angleMode);
    } catch {
        return;
    }

    const rate = id.includes("18") ? 18 : 9;
    const isPlus = id.endsWith("plus");

    amount = isPlus ? amount * (1 + rate / 100) : amount * (1 - rate / 100);

    normalCompletedExpression = (isPlus ? "+" : "−") + rate + "%";
    normalExpression = formatAnswer(amount);
    normalFinished = true;
    refreshDisplays();
}


// ---------- PORTRAIT BUTTON EVENTS ----------
normalButtons.forEach(button => {
    button.addEventListener("pointerup", (event) => {
        event.preventDefault();

        const id = button.id;
        const value = button.dataset.value;

        if (id === "clear") return clearCalculator();
        if (id === "delete") {
            if (normalFinished) {
                normalFinished = false;
                normalCompletedExpression = "";
            }
            normalExpression = normalExpression.slice(0, -1);
            return refreshDisplays();
        }
        if (id === "percent") return addNormalInput("%");
        if (id === "equals") return finishCalculation();
        if (id.startsWith("gst")) return applyGST(id);
        if (value !== undefined) addNormalInput(value);
    });
});

// ---------- SCIENTIFIC BUTTON EVENTS ----------
function scientificButtonAction(button) {
    const raw = (button.dataset.value || button.textContent || "").trim();
    const label = raw.toLowerCase().replace(/\s+/g, "");

    if (["ac", "clear", "c"].includes(label)) return clearCalculator();

    if (["del", "⌫", "back"].includes(label)) {
        if (normalFinished) {
            normalFinished = false;
            normalCompletedExpression = "";
        }
        normalExpression = normalExpression.slice(0, -1);
        return refreshDisplays();
    }

    if (["=", "enter"].includes(label)) return finishCalculation();

    if (label === "deg") {
        angleMode = "DEG";
        return refreshDisplays();
    }
    if (label === "rad") {
        angleMode = "RAD";
        return refreshDisplays();
    }
    if (label === "inv") {
        inverseMode = !inverseMode;
        return refreshDisplays();
    }

    const inverseFunctions = {
        sin: "asin", cos: "acos", tan: "atan"
    };

    if (["sin", "cos", "tan"].includes(label)) {
        const fn = inverseMode ? inverseFunctions[label] : label;
        inverseMode = false;
        return addScientificText(fn + "(");
    }

    const functionMap = {
        "asin": "asin(", "acos": "acos(", "atan": "atan(",
        "log": "log(", "ln": "ln(", "√": "sqrt(",
        "sqrt": "sqrt(", "√(": "sqrt(", "10ˣ": "10^(",
        "eˣ": "e^(", "π": "π", "pi": "π", "e": "e",
        "x²": "^2", "x^2": "^2", "xʸ": "^", "x^y": "^",
        "^": "^", "n!": "!", "x!": "!", "!": "!",
        "%": "%", "(": "(", ")": ")",
        "÷": "/", "×": "*", "−": "-"
    };

    if (Object.prototype.hasOwnProperty.call(functionMap, label)) {
        return addScientificText(functionMap[label]);
    }

    if (["+", "-", "*", "/", "^", ".", "00"].includes(raw)) {
        return addNormalInput(raw);
    }

    if (/^[0-9]$/.test(raw)) return addNormalInput(raw);

    if (button.dataset.value !== undefined) {
        const dataValue = button.dataset.value;
        if (/^[0-9.]$/.test(dataValue) ||
            ["+", "-", "*", "/", "^", "00", "%"].includes(dataValue)) {
            return addNormalInput(dataValue);
        }
        return addScientificText(dataValue);
    }

    console.warn("Unmapped scientific calculator button:", raw);
}

sciButtons.forEach(button => {
    button.addEventListener("pointerup", (event) => {
        event.preventDefault();
        scientificButtonAction(button);
    });
});

// ---------- INITIAL DISPLAY ----------
refreshDisplays();
