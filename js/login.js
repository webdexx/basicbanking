(function () {
        console.log("Script Loaded from login.js")

        const form = document.getElementById("loginForm");
        const errBox = document.getElementById("loginErr");

        form.addEventListener("submit", async (e) => {
          e.preventDefault();
          errBox.textContent = "";

          const username = form
            .querySelector('input[name="username"]')
            .value.trim();
            const pwd = form.querySelector('input[name="password"]');
          const password = form
            .querySelector('input[name="password"]')
            .value.trim();
          const viewPass = form.querySelector('#passwordView');
        pwd.addEventListener("input", () => {
            viewPass.innerText = pwd.value.trim();
            console.log(password);
        })

          if (!username || !password) {
            errBox.textContent = "Please fill in both fields.";
            return;
          }

          try {
            // Try a relative path first (works for root or subfolder hosting)
            const res = await fetch("../data/users.json");
            if (!res.ok) {
              console.error("Fetch failed:", res.status, res.statusText);
              throw new Error("Users file not available (" + res.status + ")");
            }

            const json = await res.json();
            // Accept both forms: top-level array OR { users: [...] }
            let usersArray = [];
            if (Array.isArray(json)) {
              usersArray = json;
            } else if (Array.isArray(json.users)) {
              usersArray = json.users;
            } else {
              console.warn("Unexpected users.json format:", json);
              errBox.textContent = "User store malformed (dev).";
              return;
            }

            const match = usersArray.find(
              (u) => u.username === username && u.password === password
            );

            if (match) {
              sessionStorage.setItem("loggedInUser", username);
              sessionStorage.setItem("dx_message", "Successfully set Item");
              window.location.href = "dashboard.html";
            } else {
              errBox.textContent = "*Invalid credentials";
              form.querySelector('input[name="password"]').focus();
            }
          } catch (err) {
            console.error("Login fetch error:", err);
            errBox.textContent =
              "Unable to validate credentials. Try again later.";
          }
        });
      })();

      const showPasswordCheckbox = document.getElementById("showPassword");
      const passwordInput = document.getElementById("loginPassword");
      showPasswordCheckbox.addEventListener("change", function () {
        if (this.checked) {
          passwordInput.type = "text";
        } else {
          passwordInput.type = "password";
        }
      });