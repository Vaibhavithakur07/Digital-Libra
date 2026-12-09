
/* =====================================
   DIGITAL LIBRA - WITHDRAW JAVASCRIPT
===================================== */

document.addEventListener("DOMContentLoaded", () => {

    const amountInput = document.getElementById("amount");
    const balanceElement = document.getElementById("availableBalance");
    const accountInfo = document.getElementById("accountInfo");

    const summaryAvailable = document.getElementById("summaryAvailable");
    const summaryWithdrawal = document.getElementById("summaryWithdrawal");
    const summaryCharge = document.getElementById("summaryCharge");
    const balanceAfter = document.getElementById("balanceAfter");

    const dateInput = document.getElementById("withdrawDate");
    const timeInput = document.getElementById("withdrawTime");

    const confirmButton = document.getElementById("confirmWithdraw");
    const cancelButton = document.getElementById("cancelWithdraw");

    const formError = document.getElementById("formError");
    const accountError = document.getElementById("accountError");

    // Get account number from URL
    const params = new URLSearchParams(window.location.search);
    const accountNumber = params.get("acc");

    // Initial account information
    accountInfo.textContent = accountNumber
        ? `A/c ${accountNumber}`
        : "A/c —";

    accountError.hidden = Boolean(accountNumber);

    /*
      TEMPORARY DISPLAY BALANCE

      Replace this with the actual customer balance
      from your existing Digital Libra data storage.
    */

    const availableBalance = Number(params.get("balance")) || 0;

    function formatCurrency(value) {
        return "₹" + Number(value).toLocaleString("en-IN");
    }

    function setCurrentDateTime() {
        const now = new Date();

        const localDate = [
            now.getFullYear(),
            String(now.getMonth() + 1).padStart(2, "0"),
            String(now.getDate()).padStart(2, "0")
        ].join("-");

        const localTime =
            String(now.getHours()).padStart(2, "0") +
            ":" +
            String(now.getMinutes()).padStart(2, "0");

        dateInput.value = localDate;
        timeInput.value = localTime;
    }

    setCurrentDateTime();

    balanceElement.textContent = formatCurrency(availableBalance);
    summaryAvailable.textContent = formatCurrency(availableBalance);

    // Update summary
    function updateSummary() {

        const amount = Number(amountInput.value) || 0;

        const charge = 0;

        const remaining = availableBalance - amount - charge;

        summaryWithdrawal.textContent = formatCurrency(amount);
        summaryCharge.textContent = formatCurrency(charge);
        balanceAfter.textContent = formatCurrency(
            Math.max(0, remaining)
        );

        confirmButton.disabled =
            !accountNumber ||
            amount <= 0 ||
            amount > availableBalance;

    }

    amountInput.addEventListener("input", updateSummary);

    // Quick amount buttons
    document.querySelectorAll("[data-amount]").forEach(button => {

        button.addEventListener("click", () => {

            amountInput.value = button.dataset.amount;
            updateSummary();

        });

    });

    // Full balance
    document.getElementById("fullBalance").addEventListener("click", () => {

        amountInput.value = availableBalance;
        updateSummary();

    });

    // Confirm withdrawal
    confirmButton.addEventListener("click", () => {

        const amount = Number(amountInput.value);

        formError.hidden = true;

        if (!accountNumber) {
            formError.textContent = "Account number is missing.";
            formError.hidden = false;
            return;
        }

        if (!Number.isSafeInteger(amount) || amount <= 0) {
            formError.textContent = "Please enter a valid withdrawal amount.";
            formError.hidden = false;
            return;
        }

        if (amount > availableBalance) {
            formError.textContent = "Insufficient account balance.";
            formError.hidden = false;
            return;
        }

        const transaction = {
            account: accountNumber,
            amount: amount,
            date: dateInput.value,
            time: timeInput.value,
            mode: document.getElementById("paymentMode").value,
            reason: document.getElementById("reason").value.trim(),
            charge: 0,
            balanceAfter: availableBalance - amount
        };

        /*
          Integration point:
          Send this transaction to your existing
          Digital Libra transaction storage.

          Do not mark the withdrawal as saved until
          the backend/storage confirms success.
        */

        window.dispatchEvent(
            new CustomEvent("digitalLibra:withdrawalRequested", {
                detail: transaction
            })
        );

        console.log("Withdrawal details ready:", transaction);

        alert(
            "Withdrawal details validated. Connect the transaction storage to save it to the passbook."
        );

    });

    // Cancel
    cancelButton.addEventListener("click", () => {

        window.location.href =
            "passbook.html?acc=" +
            encodeURIComponent(accountNumber || "");

    });

    updateSummary();

});
