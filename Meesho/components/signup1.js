document.querySelector("#signupBtn").addEventListener("click", function(event){
    event.preventDefault();

    // User enters phone number
    var name = document.querySelector("#phone").value; // send as 'name' to backend
    var email = document.querySelector("#email").value;
    var password = document.querySelector("#pass").value;

    if(!name || !email || !password){
        alert("Please fill all fields!");
        return;
    }

    fetch("http://localhost:3000/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }) // send phone as 'name'
    })
    .then(res => res.json())
    .then(data => {
        alert(data.message);
        if(data.message === "Signup success"){
            window.location.href = "login1.html";
        }
    })
    .catch(err => console.error("Error:", err));
});
