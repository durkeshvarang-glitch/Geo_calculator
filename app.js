

// ==========================================
// GEO CALCULATOR FINAL
// SHARED PORTRAIT + LANDSCAPE
// FINAL ANSWER LOCK + GST + OPERATOR CONTROL
// ==========================================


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


// ==========================================
// DISPLAY SYMBOLS
// ==========================================

function formatDisplay(text) {
    return String(text)
        .replace(/\*/g, "×")
        .replace(/\//g, "÷")
        .replace(/-/g, "−");
}


// ==========================================
// CALCULATOR ENGINE
// ==========================================

function calculate(input, mode = "DEG") {

    let tokens = input.match(
        /(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?|π|pi|sqrt|asin|acos|atan|sin|cos|tan|log|ln|[a-zA-Z]+|[()+\-*/^%!]/gi
    );

    if (!tokens) throw new Error("Invalid expression");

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

    function primary() {

        let token = take();

        if (token === undefined) {
            throw new Error("Incomplete expression");
        }

        let value;

        if (token === "(") {

            value = addSub();

            if (!match(")")) {
                throw new Error("Missing bracket");
            }

        } else if (token === "+") {

            value = primary();

        } else if (token === "-") {

            value = -primary();

        } else if (!isNaN(Number(token))) {

            value = Number(token);

        } else if (/^(π|pi)$/i.test(token)) {

            value = Math.PI;

        } else if (token.toLowerCase() === "e") {

            value = Math.E;

        } else if (/^(sin|cos|tan|asin|acos|atan|log|ln|sqrt)$/i.test(token)) {

            let functionName = token.toLowerCase();
            let argument;

            if (match("(")) {

                argument = addSub();

                if (!match(")")) {
                    throw new Error("Missing bracket");
                }

            } else {

                argument = primary();

            }

            switch (functionName) {

                case "sin":
                    value = Math.sin(
                        mode === "DEG" ? argument * Math.PI / 180 : argument
                    );
                    break;

                case "cos":
                    value = Math.cos(
                        mode === "DEG" ? argument * Math.PI / 180 : argument
                    );
                    break;

                case "tan":
                    value = Math.tan(
                        mode === "DEG" ? argument * Math.PI / 180 : argument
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

        while (match("!")) {

            if (value < 0 || !Number.isInteger(value) || value > 170) {
                throw new Error("Invalid factorial");
            }

            let factorial = 1;

            for (let i = 2; i <= value; i++) {
                factorial *= i;
            }

            value = factorial;
        }

        while (match("%")) {
            value /= 100;
        }

        return value;
    }

    function power() {

        let value = primary();

        if (match("^")) {
            value = Math.pow(value, power());
        }

        return value;
    }

    function multiplyDivide() {

        let value = power();

        while (peek() === "*" || peek() === "/") {

            let operator = take();
            let next = power();

            value = operator === "*" ? value * next : value / next;
        }

        return value;
    }

    function addSub() {

        let value = multiplyDivide();

        while (peek() === "+" || peek() === "-") {

            let operator = take();
            let next = multiplyDivide();

            value = operator === "+" ? value + next : value - next;
        }

        return value;
    }

    let answer = addSub();

    if (position < tokens.length) {
        throw new Error("Invalid expression");
    }

    if (!Number.isFinite(answer)) {
        throw new Error("Math error");
    }

    return answer;
}


// ==========================================
// ANSWER FORMAT
// ==========================================

function formatAnswer(number) {

    if (Math.abs(number) < 1e-12) number = 0;

    return Number(number.toPrecision(12)).toString();
}


// ==========================================
// OPERATOR CHECK
// ==========================================

function hasBinaryOperator(text) {

    for (let i = 0; i < text.length; i++) {

        const char = text[i];

        if (!"+-*/^".includes(char)) continue;

        const previous = text[i - 1];

        // Unary plus/minus
        if (
            i === 0 ||
            previous === "(" ||
            previous === "+" ||
            previous === "-" ||
            previous === "*" ||
            previous === "/" ||
            previous === "^"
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


// ==========================================
// SHARED DISPLAY STATE
// ==========================================

function getDisplayState() {

    if (normalFinished) {
        return "finished";
    }

    if (!normalExpression) {
        return "empty";
    }

    try {

        calculate(normalExpression, angleMode);

        return endsWithOperator(normalExpression)
            ? "single"
            : (hasBinaryOperator(normalExpression) ? "live" : "single");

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

        expression.style.fontSize = "26px";
        result.style.fontSize = "58px";
        result.style.fontWeight = "400";
        result.style.color = "#ffffff";

        return;
    }

    try {

        let answer = calculate(normalExpression, angleMode);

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

        result.style.fontSize = "58px";
        result.style.color = "#ffffff";
    }
}


// ==========================================
// LANDSCAPE DISPLAY
// ==========================================

function showScientific() {

    const state = getDisplayState();

    if (state === "finished") {

        sciExpression.textContent = formatDisplay(normalCompletedExpression);
        sciResult.textContent = formatDisplay(normalExpression);

        sciExpression.style.fontSize = "26px";
        sciExpression.style.color = "#999999";

        sciResult.style.fontSize = "42px";
        sciResult.style.fontWeight = "700";
        sciResult.style.color = "#ffffff";

        return;
    }

    if (state === "empty" || state === "single") {

        sciExpression.textContent = "";
        sciResult.textContent = formatDisplay(normalExpression || "0");

        sciExpression.style.fontSize = "24px";
        sciResult.style.fontSize = "48px";
        sciResult.style.fontWeight = "400";
        sciResult.style.color = "#ffffff";

        return;
    }

    try {

        let answer = calculate(normalExpression, angleMode);

        sciExpression.textContent = formatDisplay(normalExpression);
        sciResult.textContent = formatAnswer(answer);

        sciExpression.style.fontSize = "28px";
        sciExpression.style.color = "#ffffff";

        sciResult.style.fontSize = "30px";
        sciResult.style.fontWeight = "400";
        sciResult.style.color = "#999999";

    } catch {

        sciExpression.textContent = "";
        sciResult.textContent = formatDisplay(normalExpression);

        sciResult.style.fontSize = "48px";
        sciResult.style.color = "#ffffff";
    }
}


// ==========================================
// REFRESH BOTH DISPLAYS
// ==========================================

function refreshDisplays() {
    showNormal();
    showScientific();
}


// ==========================================
// SHARED NUMBER INPUT
// ==========================================

function addNormalInput(value) {

    if (normalFinished) {

        if (/^[0-9.]$/.test(value) || value === "00") {

            normalExpression = "";
            normalCompletedExpression = "";

        }

        normalFinished = false;
    }

    // IGNORE ZERO AT EMPTY START

    if (
        normalExpression === "" &&
        (value === "0" || value === "00")
    ) {
        refreshDisplays();
        return;
    }

    // EMPTY START: ONLY MINUS, PERCENT OR NUMBER

    if (normalExpression === "") {

        if (value === "-") {
            normalExpression = "-";
        } else if (value === "%") {
            normalExpression = "%";
        } else if (value === ".") {
            normalExpression = "0.";
        } else if (/^[0-9]$/.test(value)) {
            normalExpression = value;
        } else {
            refreshDisplays();
            return;
        }

        refreshDisplays();
        return;
    }

    // PERCENT WAS PRESSED FIRST, THEN NUMBER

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

    // MINUS AT START: ALLOW NUMBER AFTER IT

    if (normalExpression === "-") {

        if (/^[0-9]$/.test(value)) {
            normalExpression += value;
        } else if (value === "00") {
            normalExpression += "0";
        } else if (value === ".") {
            normalExpression += "0.";
        } else {
            refreshDisplays();
            return;
        }

        refreshDisplays();
        return;
    }

    // BLOCK INVALID OPERATORS AT START OF EXPRESSION

    if (
        ["+", "*", "/", "^"].includes(value) &&
        normalExpression === ""
    ) {
        refreshDisplays();
        return;
    }

    normalExpression += value;

    refreshDisplays();
}


// ==========================================
// FINAL EQUALS FUNCTION
// ==========================================

function finishCalculation() {

    if (!normalExpression.trim()) {
        refreshDisplays();
        return;
    }

    if (normalFinished) {
        refreshDisplays();
        return;
    }

    // SINGLE NUMBER: KEEP NORMAL DISPLAY

    if (
        /^-?(?:\d+\.?\d*|\.\d+)$/.test(normalExpression)
    ) {
        refreshDisplays();
        return;
    }

    try {

        let answer = calculate(normalExpression, angleMode);

        normalCompletedExpression = normalExpression;
        normalExpression = formatAnswer(answer);
        normalFinished = true;

    } catch {

        refreshDisplays();
        return;
    }

    refreshDisplays();
}


// ==========================================
// NORMAL CALCULATOR BUTTONS
// ==========================================

normalButtons.forEach(button => {

    button.addEventListener("click", () => {

        const id = button.id;
        const value = button.dataset.value;

        if (id === "clear") {

            normalExpression = "";
            normalCompletedExpression = "";
            normalFinished = false;

            refreshDisplays();
            return;
        }

        if (id === "delete") {

            normalFinished = false;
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
// GST CALCULATION
// ==========================================

function applyGST(id) {

    if (!normalExpression.trim() || normalExpression === "-") {
        refreshDisplays();
        return;
    }

    let amount;

    try {

        amount = calculate(normalExpression, angleMode);

    } catch {

        refreshDisplays();
        return;
    }

    if (!Number.isFinite(amount)) {
        refreshDisplays();
        return;
    }

    let rate = id.includes("18") ? 18 : 9;

    let isPlus = id.endsWith("plus");

    if (isPlus) {
        amount = amount * (1 + rate / 100);
    } else {
        amount = amount * (1 - rate / 100);
    }

    normalCompletedExpression = (isPlus ? "+" : "−") + rate + "%";

    normalExpression = formatAnswer(amount);

    normalFinished = true;

    refreshDisplays();
}


// ==========================================
// SCIENTIFIC BUTTONS
// ==========================================

sciButtons.forEach(button => {

    button.addEventListener("click", () => {

        let value = button.textContent.trim();

        // AC

        if (value === "AC") {

            normalExpression = "";
            normalCompletedExpression = "";
            normalFinished = false;
            inverseMode = false;

            refreshDisplays();
            return;
        }

        // DELETE

        if (value === "DEL") {

            normalFinished = false;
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

        // INVERSE

        if (value === "inv") {

            inverseMode = !inverseMode;
            button.style.color = inverseMode ? "#ff9f32" : "#ffffff";

            return;
        }

        // EQUALS

        if (value === "=") {

            finishCalculation();
            return;
        }

        // PERCENT

        if (value === "%") {

            addNormalInput("%");
            return;
        }

        // FUNCTIONS

        const functions = {

            "sin": inverseMode ? "asin(" : "sin(",
            "cos": inverseMode ? "acos(" : "cos(",
            "tan": inverseMode ? "atan(" : "tan(",
            "log": "log(",
            "ln": "ln(",
            "√": "sqrt("

        };

        if (functions[value]) {

            addScientificText(functions[value]);
            return;
        }

        // CONSTANTS

        if (value === "π" || value === "e") {

            addScientificText(value);
            return;
        }

        // FACTORIAL

        if (value === "!") {

            addScientificText("!");
            return;
        }

        // POWER

        if (value === "^") {

            addNormalInput("^");
            return;
        }

        // OPERATORS

        const symbols = {

            "×": "*",
            "÷": "/",
            "−": "-"

        };

        if (symbols[value]) {
            value = symbols[value];
        }

        if (
            /^[0-9.]$/.test(value) ||
            value === "00" ||
            ["+", "-", "*", "/", "(", ")"].includes(value)
        ) {

            addNormalInput(value);
        }

    });

});


// ==========================================
// SCIENTIFIC FUNCTION INPUT
// ==========================================

function addScientificText(value) {

    if (normalFinished) {

        if (/^[0-9.]$/.test(value) || value === "00") {

            normalExpression = "";
            normalCompletedExpression = "";

        }

        normalFinished = false;
    }

    // PREVENT OPERATOR / FACTORIAL AT EMPTY START

    if (!normalExpression && (value === "!" || value === "^")) {
        refreshDisplays();
        return;
    }

    // AUTOMATIC MULTIPLICATION

    const last = normalExpression.slice(-1);

    if (
        (value === "π" || value === "e" || value.includes("(")) &&
        /[0-9.)πe]$/i.test(last)
    ) {

        normalExpression += "*";
    }

    normalExpression += value;

    refreshDisplays();
}


// ==========================================
// INITIAL DISPLAY
// ==========================================

refreshDisplays();


// ==========================================
// ORIENTATION CHANGE
// ==========================================

window.addEventListener("resize", refreshDisplays);

window.addEventListener("orientationchange", refreshDisplays);
