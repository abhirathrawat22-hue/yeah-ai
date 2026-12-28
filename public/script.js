const sidebar = document.querySelector(".sidebar");
const menuBtn = document.getElementById("menuBtn");

menuBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    sidebar.classList.toggle("open");
});

document.addEventListener("click", (e) => {
    if (!e.target.closest(".plus-wrap")) {
        plusMenu.hidden = true;
    }
    if (sidebar && !e.target.closest(".sidebar") && !e.target.closest("#menuBtn")) {
        sidebar.classList.remove("open");
    }
});
