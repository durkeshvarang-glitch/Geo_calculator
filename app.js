// ==========================================
// GEO CALCULATOR FINAL
// PORTRAIT + LANDSCAPE SHARED ENGINE
// ==========================================

// ELEMENTS
const expression = document.getElementById("expression");
const result = document.getElementById("result");
const normalButtons = document.querySelectorAll("#buttons button");

const sciExpression = document.getElementById("sci-expression");
const sciResult = document.getElementById("sci-result");
const sciButtons = document.querySelectorAll("#sci-buttons button");

// SHARED STATE
let normalExpression = "";
let normalCompletedExpression = "";
let normalFinished = false;

let angleMode = "DEG";
let inverseMode = false;


// ==========================================
// DISPLAY FORMAT
// ==========================================

function formatDisplay(text) {
    return String(text)
        .replace(/\*/g, "×")
        .replace(/\//g, "÷")
        .replace(/-/g, "−");
}

function formatAnswer(number) {
    if (Math.abs(number) < 1e-12) number = 0;
    return Number(number.toPrecision(12)).toString();
}


// ==========================================
// EXPRESSION TOKENIZER
// ==========================================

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

        if (!match) {
            throw new Error("Invalid character");
        }

        tokens.push(match[0]);
        position = regex.lastIndex;
    }

    // IMPLICIT MULTIPLICATION
    const output = [];

    function endsValue(token) {
        return (
            !isNaN(Number(token)) ||
            /^(π|pi|e)$/i.test(token) ||
            token === ")" ||
            token === "!" ||
            token === "%"
        );
    }

    function startsValue(token) {
        return (
            !isNaN(Number(token)) ||
            /^(π|pi|e)$/i.test(token) ||
            token === "(" ||
            /^(sin|cos|tan|asin|acos|atan|log|ln|sqrt)$/i.test(token)
        );
    }

    for (let i = 0; i < tokens.length; i++) {

        const current = tokens[i];
        const previous = output[output.length - 1];

        if (
            previous &&
            endsValue(previous) &&
            startsValue(current)
        ) {
            output.push("*");
        }

        output.push(current);
    }

    return output;
}


// ==========================================
// CALCULATOR ENGINE
// ==========================================

function calculate(input, mode = "DEG") {

    const tokens = tokenize(input);

    if (!tokens.length) {
        throw new Error("Empty expression");
    }

    let position = 0;

    function peek() {
        return tokens[position];
    }

    function take() {
        return tokens[position++];
    }

    function match(value) {
        if (peek() === value) {
            take();
            return true;
        }
        return false;
    }

    // PRIMARY
    function primary() {

        const token = take();

        if (token === undefined) {
            throw new Error("Incomplete expression");
        }

        let value;

        if (token === "(") {

            value = addSub();

            if (!match(")")) {
                throw new Error("Missing bracket");
            }

        } else if (!isNaN(Number(token))) {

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

                if (!match(")")) {
                    throw new Error("Missing bracket");
                }

            } else {

                argument = unary();

            }

            switch (name) {

                case "sin":
                    value = Math.sin(
                        mode === "DEG"
                            ? argument * Math.PI / 180
                            : argument
                    );
                    break;

                case "cos":
                    value = Math.cos(
                        mode === "DEG"
                            ? argument * Math.PI / 180
                            : argument
                    );
                    break;

                case "tan":
                    value = Math.tan(
                        mode === "DEG"
                            ? argument * Math.PI / 180
                            : argument
                    );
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

                case "log":
                    value = Math.log10(argument);
                    break;

                case "ln":
                    value = Math.log(argument);
                    break;

                case "sqrt":
                    value = Math.sqrt(argument);
                    break;
            }

        } else {

            throw new Error("Invalid value");
        }

        return value;
    }

    // FACTORIAL AND PERCENT
    function postfix() {

        let value = primary();

        while (peek() === "!" || peek() === "%") {

            const operator = take();

            if (operator === "!") {

                if (
                    value < 0 ||
                    !Number.isInteger(value) ||
                    value > 170
                ) {
                    throw new Error("Invalid factorial");
                }

                let factorial = 1;

                for (let i = 2; i <= value; i++) {
                    factorial *= i;
                }

                value = factorial;

            } else {

                value /= 100;
            }
        }

        return value;
    }

    // POWER
    function power() {

        let value = postfix();

        if (match("^")) {
            value = Math.pow(value, unary());
        }

        return value;
    }

    // UNARY
    function unary() {

        if (match("+")) return unary();
        if (match("-")) return -unary();

        return power();
    }

    // MULTIPLICATION / DIVISION
    function multiplyDivide() {

        let value = unary();

        while (peek() === "*" || peek() === "/") {

            const operator = take();
            const next = unary();

            value = operator === "*"
                ? value * next
                : value / next;
        }

        return value;
    }

    // ADDITION / SUBTRACTION
    function addSub() {

        let value = multiplyDivide();

        while (peek() === "+" || peek() === "-") {

            const operator = take();
            const next = multiplyDivide();

            value = operator === "+"
                ? value + next
                : value - next;
        }

        return value;
    }

    const answer = addSub();

    if (position !== tokens.length) {
        throw new Error("Invalid expression");
    }

    if (!Number.isFinite(answer)) {
        throw new Error("Math error");
    }

    return answer;
}


// ==========================================
// EXPRESSION CHECKS
// ==========================================

function hasBinaryOperator(text) {

    for (let i = 0; i < text.length; i++) {

        const char = text[i];

        if (!"+-*/^".includes(char)) continue;

        const previous = text[i - 1];

        if (
            i === 0 ||
            previous === "(" ||
            "+-*/^".includes(previous)
        ) {
            continue;
        }

        return true;
    }

    return false;
}

function endsWithOperator(text) {
    return /[+*/^]$/.test(text) ||
        (text.endsWith("-") && text.length > 1);
}

function getDisplayState() {

    if (normalFinished) return "finished";
    if (!normalExpression) return "empty";

    try {

        calculate(normalExpression, angleMode);

        if (endsWithOperator(normalExpression)) return "single";

        return hasBinaryOperator(normalExpression)
            ? "live"
            : "single";

    } catch {

        return "single";
    }
}


// ==========================================
// PORTRAIT DISPLAY
// ==========================================

function showNormal() {

    const state = getDisplayState();

    if (state === "finished") {

        expression.textContent =
            formatDisplay(normalCompletedExpression);

        result.textContent =
            formatDisplay(normalExpression);

        expression.style.fontSize = "26px";
        expression.style.color = "#999999";

        result.style.fontSize = "58px";
        result.style.fontWeight = "700";
        result.style.color = "#ffffff";

        return;
    }

    if (state === "empty" || state === "single") {

        expression.textContent = "";

        result.textContent =
            formatDisplay(normalExpression || "0");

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


// ==========================================
// LANDSCAPE DISPLAY
// ==========================================

function showScientific() {

    const state = getDisplayState();

    if (state === "finished") {

        sciExpression.textContent =
            formatDisplay(normalCompletedExpression);

        sciResult.textContent =
            formatDisplay(normalExpression);

        sciExpression.style.color = "#999999";

        sciResult.style.fontSize = "42px";
        sciResult.style.fontWeight = "700";
        sciResult.style.color = "#ffffff";

        return;
    }

    if (state === "empty" || state === "single") {

        sciExpression.textContent = "";

        sciResult.textContent =
            formatDisplay(normalExpression || "0");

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


// ==========================================
// REFRESH
// ==========================================

function refreshDisplays() {
    showNormal();
    showScientific();
}


// ==========================================
// CLEAR
// ==========================================

function clearCalculator() {

    normalExpression = "";
    normalCompletedExpression = "";
    normalFinished = false;
    inverseMode = false;

    refreshDisplays();
}


// ==========================================
// NUMBER AND OPERATOR INPUT
// ==========================================

function addNormalInput(value) {

    if (normalFinished) {

        if (
            /^[0-9.]$/.test(value) ||
            value === "00"
        ) {
            normalExpression = "";
        }

        normalCompletedExpression = "";
        normalFinished = false;
    }

    // EMPTY START
    if (!normalExpression) {

        if (value === "-") {
            normalExpression = "-";
        } else if (value === "%") {
            normalExpression = "%";
        } else if (value === ".") {
            normalExpression = "0.";
        } else if (/^[0-9]$/.test(value)) {
            normalExpression = value;
        } else if (value === "00") {
            return;
        } else {
            refreshDisplays();
            return;
        }

        refreshDisplays();
        return;
    }

    // PERCENT FIRST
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

    // MINUS FIRST
    if (normalExpression === "-") {

        if (/^[0-9]$/.test(value)) {
            normalExpression += value;
        } else if (value === "00") {
            normalExpression += "0";
        } else if (value === ".") {
            normalExpression += "0.";
        } else {
            return;
        }

        refreshDisplays();
        return;
    }

    const last = normalExpression.slice(-1);

    // DECIMAL CONTROL
    if (value === ".") {

        const currentNumber =
            normalExpression.match(/[0-9.]+$/);

        if (currentNumber && currentNumber[0].includes(".")) {
            return;
        }

        if (/[0-9]$/.test(normalExpression)) {
            normalExpression += ".";
        } else if (/[+*/^(]$/.test(normalExpression) || last === "-") {
            normalExpression += "0.";
        }

        refreshDisplays();
        return;
    }

    // NUMBER AFTER CLOSING BRACKET
    if (/^[0-9]$/.test(value) && last === ")") {
        normalExpression += "*" + value;
        refreshDisplays();
        return;
    }

    // DOUBLE ZERO
    if (value === "00") {

        if (/[0-9.]$/.test(normalExpression)) {
            normalExpression += "00";
        } else if (last === ")") {
            normalExpression += "*00";
        }

        refreshDisplays();
        return;
    }

    // PERCENT
    if (value === "%") {

        if (/[0-9)!πe]$/i.test(normalExpression)) {
            if (!normalExpression.endsWith("%")) {
                normalExpression += "%";
            }
        }

        refreshDisplays();
        return;
    }

    // OPERATOR CONTROL
    if (["+", "*", "/", "^", "-"].includes(value)) {

        if (last === "(") {
            if (value === "-") normalExpression += "-";
            refreshDisplays();
            return;
        }

        if (/[+*/^]$/.test(normalExpression)) {

            if (value === "-") {
                normalExpression += "-";
            }

            refreshDisplays();
            return;
        }

        if (last === "-") {
            refreshDisplays();
            return;
        }

        if (/[0-9)!%πe]$/i.test(normalExpression)) {
            normalExpression += value;
        }

        refreshDisplays();
        return;
    }

    // NORMAL DIGITS
    if (/^[0-9]$/.test(value)) {
        normalExpression += value;
    }

    refreshDisplays();
}


// ==========================================
// SCIENTIFIC TEXT INPUT
// ==========================================

function addScientificText(value) {

    if (normalFinished) {

        normalExpression = "";
        normalCompletedExpression = "";
        normalFinished = false;
    }

    const last = normalExpression.slice(-1);

    // AUTO MULTIPLICATION
    if (
        (value === "π" ||
         value === "e" ||
         value.includes("(")) &&
        /[0-9.)πe]$/i.test(last)
    ) {
        normalExpression += "*";
    }

    // FACTORIAL ONLY AFTER A VALUE
    if (
        value === "!" &&
        !/[0-9)!πe]$/i.test(normalExpression)
    ) {
        return;
    }

    normalExpression += value;

    refreshDisplays();
}


// ==========================================
// EQUALS
// ==========================================

function finishCalculation() {

    if (!normalExpression.trim()) {
        return;
    }

    if (normalFinished) {
        return;
    }

    // SINGLE NUMBER
    if (/^-?(?:\d+\.?\d*|\.\d+)$/.test(normalExpression)) {
        return;
    }

    try {

        const answer = calculate(normalExpression, angleMode);

        normalCompletedExpression = normalExpression;
        normalExpression = formatAnswer(answer);
        normalFinished = true;

    } catch {

        return;
    }

    refreshDisplays();
}


// ==========================================
// GST
// ==========================================

function applyGST(id) {

    if (!normalExpression.trim() || normalExpression === "-") {
        return;
    }

    let amount;

    try {
        amount = calculate(normalExpression, angleMode);
    } catch {
        return;
    }

    const rate = id.includes("18") ? 18 : 9;
    const isPlus = id.endsWith("plus");

    amount = isPlus
        ? amount * (1 + rate / 100)
        : amount * (1 - rate / 100);

    normalCompletedExpression =
        (isPlus ? "+" : "−") + rate + "%";

    normalExpression = formatAnswer(amount);
    normalFinished = true;

    refreshDisplays();
}


// ==========================================
// PORTRAIT BUTTONS
// ==========================================

normalButtons.forEach(button => {

    button.addEventListener("click", () => {

        const id = button.id;
        const value = button.dataset.value;

        if (id === "clear") {
            clearCalculator();
            return;
        }

        if (id === "delete") {

            if (normalFinished) {
                normalFinished = false;
                normalCompletedExpression = "";
            }

            normalExpression = normalExpression.slice(0, -1);

            refreshDisplays();
            return;
        }

        if (id === "percent") {
            addNormalInput("%");
            return;
        }

        if (id === "equals") {
            finishCalculation();
            return;
        }

        if (id.startsWith("gst")) {
            applyGST(id);
            return;
        }

        if (value !== undefined) {
            addNormalInput(value);
        }
    });
});


// ==========================================
// LANDSCAPE SCIENTIFIC BUTTONS
// ==========================================

sciButtons.forEach(button => {

    button.addEventListener("click", () => {

        let value = button.textContent.trim();

        // CLEAR
        if (value === "AC") {
            clearCalculator();
            return;
        }

        // DELETE
        if (value === "DEL") {

            if (normalFinished) {
                normalFinished = false;
                normalCompletedExpression = "";
            }

            normalExpression = normalExpression.slice(0, -1);

            refreshDisplays();
            return;
        }

        // ANGLE MODE
        if (value === "rad") {
            angleMode = "RAD";
            refreshDisplays();
            return;
        }

        if (value === "deg") {
            angleMode = "DEG";
            refreshDisplays();
            return;
        }

        // INVERSE M