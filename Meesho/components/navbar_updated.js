const navbar = ()=>{
    const isLoggedIn = localStorage.getItem("isLoggedIn") === "true";
    const userName = localStorage.getItem("userName") || "User";

    return `
    <div id="leftNav">
        <div id="logoMeesho">
            <img src="https://www.meesho.com/assets/svgicons/meeshoLogo.svg" alt="logo">
        </div>

        <div id="searchNavbar">
            <svg xmlns="http://www.w3.org/2000/svg" width="30" height="20" fill="currentColor" class="bi bi-search" viewBox="0 0 16 16">
                <path d="M11.742 10.344a6.5 6.5 0 1 0-1.397 1.398h-.001c.03.04.062.078.098.115l3.85 3.85a1 1 0 0 0 1.415-1.414l-3.85-3.85a1.007 1.007 0 0 0-.115-.1zM12 6.5a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0z"/>
            </svg>
            <input type="text" id="InputNavbar" placeholder="Try Tshirt ,Kurta, shoes , Saree or By Product Code">
        </div>
    </div>

    <div id="RightNav">
        <ul>
            <li id="download">
                <a href="#"><i class="bi bi-phone-fill"></i> Download 
                    <div id="playStoreHover">
                        <div>
                            <a href="#"> Download From- </a>         
                            <a href="https://play.google.com/store/apps/details?id=com.meesho.supply"> 
                                <img src="https://upload.wikimedia.org/wikipedia/commons/7/78/Google_Play_Store_badge_EN.svg" alt="Get it on Google Play"> 
                            </a>
                            <a href="https://play.google.com/store/apps/details?id=com.meesho.supply"> 
                                <img src="https://developer.apple.com/assets/elements/badges/download-on-the-app-store.svg" alt="Download on the App Store">
                            </a>
                        </div>
                    </div>
                </a>
            </li>
            <li><a href="become_seller.html"><i class="bi bi-shop"></i>Become a Supplier</a></li>
            <li id="cartHhover">
                <a href="#"><i class="bi bi-person-circle"></i> Profile 
                    <div id="signupHover">
                        <div>
                            <a href="#">Hello ${userName}</a>
                            ${isLoggedIn ? `
                                <a href="myorders.html"><i class="bi bi-bag-heart"></i>My Orders</a>
                                <hr>
                                <a href="#" onclick="logout()"><i class="bi bi-box-arrow-right"></i>Logout</a>
                            ` : `
                                <a href="#">To Access Your Meesho Account</a>
                                <a href="login1.html">Login</a>
                                <a href="signup1.html">Sign Up</a>
                            `}
                        </div>
                    </div>
                </a>
            </li>
            <li><a href="cart.html"> <i class="bi bi-cart"></i>Cart</a></li>
        </ul>
    </div>
    <script>
        function logout() {
            localStorage.removeItem("isLoggedIn");
            localStorage.removeItem("loggedInUser");
            localStorage.removeItem("token");
            localStorage.removeItem("userRole");
            localStorage.removeItem("userName");
            window.location.href = "index.html";
        }
    </script>`
}
export default navbar;