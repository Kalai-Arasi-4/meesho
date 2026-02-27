const form = document.querySelector("#form");

form.addEventListener("submit", function(event){
    event.preventDefault();

    const email = document.querySelector("#email").value.trim();
    const password = document.querySelector("#pass").value.trim();

    if(!email || !password){
        alert("Please fill all fields!");
        return;
    }

    fetch("http://localhost:5000/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
    })
    .then(res => res.json())
    .then(data => {
        if(data.token){
            localStorage.setItem("token", data.token);
            localStorage.setItem("userRole", data.role);
            localStorage.setItem("userName", data.user.name);
            localStorage.setItem("isLoggedIn", "true");
            localStorage.setItem("loggedInUser", JSON.stringify(data.user));
            
            alert("Login Successful!");
            
            // Role-based redirect
            if(data.role === "admin") {
                window.location.href = "admin-dashboard.html";
            } else {
                window.location.href = "index.html";
            }
        } else {
            alert(data.message || "Invalid login credentials");
        }
    })
    .catch(err => {
        console.error("Error:", err);
        alert("Something went wrong. Try again later.");
    });
});
