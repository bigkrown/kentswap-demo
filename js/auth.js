/** Toggle Password */
const passwordInput = document.getElementById("password");
const togglePassword = document.getElementById("togglePassword");

let isPasswordVisible = true; // true means currently showing the password
if (togglePassword) {
  togglePassword.addEventListener("click", () => {
    if (isPasswordVisible) {
      // Hide it
      passwordInput.type = "password";
      togglePassword.innerHTML = '<i class="bi bi-eye"></i> Show';
      isPasswordVisible = false;
    } else {
      // Show it
      passwordInput.type = "text";
      togglePassword.innerHTML = '<i class="bi bi-eye-slash"></i> Hide';
      isPasswordVisible = true;
    }
  });
}

/** Captcha */
function loadCaptcha() {
  $.get("/captcha/generate", function (data) {
    const captchaHtml = `
                <div class="row align-items-left g-2 mt-1 mb-3  form-group">
                    <!-- CAPTCHA Image -->
                    <div class="col-md-5 text-left">
                        ${data.captcha_image}
                        <br /><a href="javascript:;" class="reload-btn">Reload Captcha</a>
                    </div>

                    <div class="col-md-7">
                        <input type="text" class="form-control form-control-xl" name="captcha" placeholder="Enter CAPTCHA" required>
                        <div class="invalid-feedback">Please complete the CAPTCHA.</div>
                    </div>
                </div>
            `;
    $("#captcha_box").html(captchaHtml);

    $(".reload-btn").click(function () {
      loadCaptcha();
    });
  });
}

//initialize login field remember me
if (document.getElementById("rememberMe")) {
  if (localStorage.getItem("remember") === "true") {
    document.getElementById("rememberMe").checked = true;
    document.getElementById("identifier").value = localStorage.getItem("email");
    document.getElementById("password").value =
      localStorage.getItem("password");
  }
}
