window.onload = async function () {
  const loggedInUser = sessionStorage.getItem("loggedInUser");
  const dx__msg = this.sessionStorage.getItem("dx_message");

  if (!loggedInUser) {
    window.location.href = "login.html"; // If no user is logged in, redirect to login page
    return;
  }

  console.log(`Logged in as:, ${loggedInUser} from the file dashboard.js`);
  console.log(dx__msg);

  // Fetch user data *after* verifying session
  try {
    const res = await fetch(`http://localhost:3000/${loggedInUser}`);
    if (!res.ok) throw new Error("Network response was not ok");

    const user = await res.json();
    console.log(user);

    // Check if user exists in JSON
    if (!user) {
      console.error("User not found in JSON data.");
      alert("User data not found!");
      return;
    }

    // Display balance

    document.getElementById("usernameDisplay").innerText =
      user.name.toUpperCase();
    document.title = `${user.name}'s Banking Account`;
    document.getElementById(
      "outstandingDisplay"
    ).innerHTML = `<p>Outstanding Amount - <span class='red'>₹${user.account.outstanding_amount.toLocaleString(
      "en-IN"
    )}/-</span></p>`;
    document
      .getElementById("recentTransactions")
      .querySelector("tbody").innerHTML = user.account.transactions
      .slice(0, 5) // Show only latest 5 transactions
      .map(
        (tx) => `
              <tr>
                <td>${tx.date}</td>
                <td>${tx.msg}</td>
                <td>₹${tx.amount.toLocaleString("en-IN")}/-</td>
                <td>${
                  tx.type === "deposit"
                    ? "<span class='green'>Deposit <i class='fas fa-sort-down'></i></span>"
                    : "<span class='red'>Withdrawal <i class='fas fa-sort-up'></i></span>"
                }</td>
              </tr>
            `
      )
      .join("");
  } catch (error) {
    console.error("Error fetching data:", error);
  }
};

// ✅ Optional: Manual Balance Refresh Button
async function ShowBalance() {
  const loggedInUser = sessionStorage.getItem("loggedInUser");
  const balanceElement = document.querySelector(".balanceElement");
  const toggleIcon = document.getElementById("toggleBalanceVisibility");
  const isHidden = toggleIcon.classList.contains("fa-eye-slash");
  toggleIcon.className = isHidden ? "far fa-eye" : "far fa-eye-slash";
  try {
    const res = await fetch(`http://localhost:3000/${loggedInUser}`);
    const user = await res.json();

    if (user) {
      const balance = user.account.balance;
      balanceElement.textContent = `₹${balance.toLocaleString("en-IN")}/-`;
      if (isHidden) {
        balanceElement.textContent = `₹${balance.toLocaleString("en-IN")}/-`;
      } else {
        balanceElement.textContent = "₹*****/-";
      }
    }
  } catch (err) {
    console.error("Error refreshing balance:", err);
  }
}

// Handle transaction form submission
document
  .getElementById("transactionForm")
  .addEventListener("submit", function (e) {
    e.preventDefault();
    const action = this.action.value;
    const amount = parseFloat(this.querySelector("#tx__amount").value);
    const getCurrentDate = () => {
      const today = new Date();
      const day = String(today.getDate()).padStart(2, "0");
      const month = String(today.getMonth() + 1).padStart(2, "0"); // Month is 0-indexed
      const year = today.getFullYear();
      return `${day}-${month}-${year}`;
    };
    const tx_msg = this.querySelector("#tx__msg").value;

    if (isNaN(amount) || amount <= 0) {
      alert("Please enter a valid amount.");
      return;
    }
    alert(`You have chosen to ${action} ₹${amount.toLocaleString("en-IN")}/-`);
    // Here you would typically send this data to the server
    async function updateBalance() {
      const loggedInUser = sessionStorage.getItem("loggedInUser");
      try {
        const res = await fetch(`http://localhost:3000/${loggedInUser}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            type: action,
            amount: amount,
            date: getCurrentDate(),
            msg: tx_msg,
          }),
        });
        const data = await res.json();
        if (user) {
          let currentBalance = user.account.balance;
          if (action === "deposit") {
            currentBalance += amount;
          } else if (action === "withdraw") {
            if (amount > currentBalance) {
              alert("Insufficient balance for this withdrawal.");
              return;
            }
            currentBalance -= amount;
          }
          user.account.balance = currentBalance;
          document.querySelector(
            ".balanceElement"
          ).textContent = `₹${currentBalance.toLocaleString("en-IN")}/-`;
          alert(
            `Transaction successful! New balance: ₹${currentBalance.toLocaleString(
              "en-IN"
            )}/-`
          );
        }
      } catch (err) {
        console.error("Error updating balance:", err);
      }
    }
    updateBalance();
    this.reset(); // Clear the form
  });

// ✅ Logout Function
function logout() {
  sessionStorage.removeItem("loggedInUser"); // Clear session
  window.location.href = "login.html";
}
