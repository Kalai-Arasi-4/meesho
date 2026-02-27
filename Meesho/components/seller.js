document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("sellerForm");
  const imageInput = document.getElementById("image");
  const preview = document.getElementById("preview");
  const message = document.getElementById("message");

  // 🖼️ Image Preview
  imageInput.addEventListener("change", function () {
    const file = this.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        preview.src = reader.result;
        preview.style.display = "block";
      };
      reader.readAsDataURL(file);
    }
  });

  // 📨 Form Submission
  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const sellerData = {
      name: document.getElementById("name").value,
      email: document.getElementById("email").value,
      phone: document.getElementById("phone").value,
      shopName: document.getElementById("shopName").value,
      category: document.getElementById("category").value,
      image: preview.src || ""
    };

    // Save temporarily in localStorage (simulate backend)
    let sellers = JSON.parse(localStorage.getItem("sellers")) || [];
    sellers.push(sellerData);
    localStorage.setItem("sellers", JSON.stringify(sellers));

    message.textContent = "✅ Seller registration submitted successfully!";
    form.reset();
    preview.style.display = "none";

    // Optional — simulate backend API call
    /*
    try {
      const response = await fetch("http://localhost:3000/api/seller/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sellerData)
      });
      const data = await response.json();
      message.textContent = data.message || "Seller added successfully!";
    } catch (error) {
      message.textContent = "❌ Error submitting seller data!";
    }
    */
  });
});
