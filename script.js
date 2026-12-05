const birthdayForm = document.getElementById("birthdayForm");
const personPhotoInput = document.getElementById("personPhoto");
const photoPreview = document.getElementById("photoPreview");
const formError = document.getElementById("formError");

function showFormError(message) {
    if (formError) formError.textContent = message;
}

function compressPhoto(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onerror = () => reject(new Error("The selected photo could not be read."));
        reader.onload = () => {
            const image = new Image();

            image.onerror = () => reject(new Error("Please choose a valid image."));
            image.onload = () => {
                const maxDimension = 1800;
                const scale = Math.min(1, maxDimension / Math.max(image.width, image.height));
                const canvas = document.createElement("canvas");
                const context = canvas.getContext("2d");

                canvas.width = Math.round(image.width * scale);
                canvas.height = Math.round(image.height * scale);

                if (!context) {
                    reject(new Error("Photo processing is not available in this browser."));
                    return;
                }

                context.fillStyle = "#ffffff";
                context.fillRect(0, 0, canvas.width, canvas.height);
                context.drawImage(image, 0, 0, canvas.width, canvas.height);

                canvas.toBlob(blob => {
                    if (!blob) {
                        reject(new Error("Could not prepare this photo. Please try another one."));
                        return;
                    }

                    const compressedReader = new FileReader();
                    compressedReader.onerror = () => reject(new Error("Could not prepare this photo."));
                    compressedReader.onload = () => resolve(compressedReader.result);
                    compressedReader.readAsDataURL(blob);
                }, "image/jpeg", 0.92);
            };
            image.src = reader.result;
        };

        reader.readAsDataURL(file);
    });
}

function calculateAge(dateString) {
    const birthDate = new Date(`${dateString}T00:00:00`);
    const today = new Date();

    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDifference = today.getMonth() - birthDate.getMonth();

    if (monthDifference < 0 ||
        (monthDifference === 0 && today.getDate() < birthDate.getDate())) {
        age--;
    }

    return age;
}

function formatDate(dateString) {
    return new Date(`${dateString}T00:00:00`).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric"
    });
}

// Photo preview and validation
if (personPhotoInput && photoPreview) {
    personPhotoInput.addEventListener("change", () => {
        const file = personPhotoInput.files[0];
        showFormError("");

        if (!file) {
            photoPreview.hidden = true;
            photoPreview.removeAttribute("src");
            document.getElementById("uploadTitle").textContent = "Choose a photo";
            return;
        }

        if (!file.type.startsWith("image/")) {
            personPhotoInput.value = "";
            showFormError("Please select an image file.");
            return;
        }

        if (file.size > 10 * 1024 * 1024) {
            personPhotoInput.value = "";
            showFormError("Your photo must be smaller than 10 MB.");
            return;
        }

        const previewUrl = URL.createObjectURL(file);
        photoPreview.src = previewUrl;
        photoPreview.hidden = false;
        document.getElementById("uploadTitle").textContent = file.name;
    });
}

// Character counter
const personalMessageInput = document.getElementById("personalMessage");
if (personalMessageInput) {
    personalMessageInput.addEventListener("input", () => {
        document.getElementById("messageCount").textContent = personalMessageInput.value.length;
    });
}

// Create personalized birthday greeting
if (birthdayForm) {
    birthdayForm.addEventListener("submit", async event => {
        event.preventDefault();
        showFormError("");

        const name = document.getElementById("personName").value.trim();
        const birthDate = document.getElementById("birthDate").value;
        const relationship = document.getElementById("relationship").value;
        const personalMessage = document.getElementById("personalMessage").value.trim();
        const photo = personPhotoInput.files[0];

        if (!name) {
            showFormError("Please enter the birthday person's name.");
            document.getElementById("personName").focus();
            return;
        }

        if (!birthDate) {
            showFormError("Please select the date of birth.");
            document.getElementById("birthDate").focus();
            return;
        }

        const selectedDate = new Date(`${birthDate}T00:00:00`);
        if (Number.isNaN(selectedDate.getTime()) || selectedDate > new Date()) {
            showFormError("Please enter a valid date of birth that is not in the future.");
            document.getElementById("birthDate").focus();
            return;
        }

        if (!photo) {
            showFormError("Please choose a photo for the birthday poster.");
            personPhotoInput.focus();
            return;
        }

        if (!photo.type.startsWith("image/") || photo.size > 10 * 1024 * 1024) {
            showFormError("Choose a valid image smaller than 10 MB.");
            return;
        }

        const createButton = document.getElementById("createButton");
        createButton.disabled = true;
        createButton.textContent = "Creating your surprise...";

        try {
            const compressedPhoto = await compressPhoto(photo);
            const birthdayData = {
                name,
                birthDate,
                relationship,
                personalMessage,
                photo: compressedPhoto
            };

            try {
                localStorage.setItem("birthdayWishesData", JSON.stringify(birthdayData));
            } catch (storageError) {
                throw new Error("Your browser storage is full. Please choose a smaller photo.");
            }

            window.location.href = "wishes.html";
        } catch (error) {
            showFormError(error.message || "Something went wrong. Please try again.");
            createButton.disabled = false;
            createButton.innerHTML = 'Create Birthday Greeting <span aria-hidden="true">✦</span>';
        }
    });
}

// Populate the greeting page
const displayName = document.getElementById("displayName");
if (displayName) {
    let data;

    try {
        data = JSON.parse(localStorage.getItem("birthdayWishesData") || "null");
    } catch (error) {
        data = null;
    }

    if (!data || !data.name || !data.photo || !data.birthDate) {
        window.location.replace("index.html");
    } else {
        displayName.textContent = data.name;
        const wishPhoto = document.getElementById("wishPhoto");
        wishPhoto.src = data.photo;
        wishPhoto.alt = `Photo of ${data.name}`;

        document.getElementById("displayDate").textContent = `🎂 ${formatDate(data.birthDate)}`;

        const age = calculateAge(data.birthDate);
        const ageElement = document.getElementById("displayAge");
        if (age >= 0) {
            ageElement.textContent = `✨ ${age} ${age === 1 ? "year" : "years"} young`;
            ageElement.hidden = false;
        }

        document.getElementById("mainWish").textContent =
            "May your life be filled with happiness, love, success and beautiful memories. May this new chapter bring you countless reasons to smile and dreams that come true.";

        const personalNote = document.getElementById("personalNote");
        if (data.personalMessage) {
            personalNote.textContent = data.personalMessage;
            personalNote.hidden = false;
        }

        const relationshipLine = document.getElementById("relationshipLine");
        if (data.relationship && data.relationship !== "Someone Special") {
            relationshipLine.textContent = `With love, for our amazing ${data.relationship.toLowerCase()}.`;
        } else {
            relationshipLine.textContent = "You make the world a little brighter just by being you.";
        }

        launchConfetti();
    }
}

// Lightweight celebration animation
function launchConfetti() {
    const layer = document.getElementById("confettiLayer");
    if (!layer || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const symbols = ["✦", "♥", "✧", "•"];
    for (let i = 0; i < 34; i++) {
        const piece = document.createElement("span");
        piece.className = "confetti-piece";
        piece.textContent = symbols[i % symbols.length];
        piece.style.left = `${Math.random() * 100}%`;
        piece.style.animationDelay = `${Math.random() * 3}s`;
        piece.style.animationDuration = `${3 + Math.random() * 3}s`;
        piece.style.fontSize = `${10 + Math.random() * 12}px`;
        layer.appendChild(piece);
    }
}

/* =====================================
   HIGH-QUALITY BIRTHDAY POSTER DOWNLOAD
===================================== */

const downloadButton = document.getElementById("downloadWishes");
const birthdayCard = document.getElementById("birthdayCard");

if (downloadButton && birthdayCard) {
    downloadButton.addEventListener("click", async () => {
        if (typeof html2canvas === "undefined") {
            alert("Please check your internet connection and try again.");
            return;
        }

        const originalText = downloadButton.innerHTML;

        try {
            downloadButton.disabled = true;
            downloadButton.innerHTML = "Preparing your poster...";

            if (document.fonts && document.fonts.ready) {
                await document.fonts.ready;
            }

            const portrait = birthdayCard.querySelector(".person-photo");

            if (portrait && !portrait.complete) {
                await new Promise(resolve => {
                    portrait.onload = resolve;
                    portrait.onerror = resolve;
                });
            }

            birthdayCard.classList.add("is-exporting");

            await new Promise(resolve =>
                requestAnimationFrame(() =>
                    requestAnimationFrame(resolve)
                )
            );

            const canvas = await html2canvas(birthdayCard, {
                scale: 3,
                backgroundColor: "#f8cbd0",
                useCORS: true,
                allowTaint: false,
                logging: false,
                imageTimeout: 15000,
                scrollX: 0,
                scrollY: 0,
                onclone: clonedDocument => {
                    const clonedCard = clonedDocument.getElementById("birthdayCard");

                    if (clonedCard) {
                        clonedCard.classList.add("is-exporting");
                        clonedCard.style.opacity = "1";
                        clonedCard.style.visibility = "visible";
                        clonedCard.style.filter = "none";
                        clonedCard.style.transform = "none";
                        clonedCard.style.boxShadow = "none";

                        clonedCard.querySelectorAll("*").forEach(element => {
                            element.style.opacity = "1";
                            element.style.visibility = "visible";
                            element.style.filter = "none";
                            element.style.animation = "none";
                            element.style.transition = "none";
                        });
                    }

                    const actions = clonedDocument.querySelector(".card-actions");
                    if (actions) actions.style.display = "none";
                }
            });

            const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));

            if (!blob) {
                alert("Could not create the poster. Please try again.");
                return;
            }

            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = "Birthday-Wishes-Poster.png";
            document.body.appendChild(link);
            link.click();
            link.remove();

            setTimeout(() => URL.revokeObjectURL(url), 2000);
        } catch (error) {
            console.error("Poster download error:", error);
            alert("Something went wrong while downloading. Please try again.");
        } finally {
            birthdayCard.classList.remove("is-exporting");
            downloadButton.disabled = false;
            downloadButton.innerHTML = originalText;
        }
    });
}
