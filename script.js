"use strict";

const DOG_BREEDS_API = "https://dog.ceo/api/breeds/list/all";
const CAT_GALLERY_API = "https://cataas.com/api/cats?limit=8";
const PET_COUNT = 8;

const petGrid = document.querySelector(".pet-grid");
const apiStatus = document.querySelector(".api-status");
const categoryTabs = document.querySelector(".category-tabs");
const searchInput = document.querySelector(".search-input");
const sortSelect = document.querySelector(".sort-select");
const emptyState = document.querySelector(".empty-state");
const petDialog = document.querySelector(".pet-dialog");
const dialogContent = document.querySelector(".dialog-content");
const toast = document.querySelector(".toast");

let pets = [];
let activeCategory = "all";
let toastTimer;

function titleCase(value) {
  return value
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function getDogBreedNames(breeds) {
  return Object.entries(breeds).flatMap(([breed, subBreeds]) =>
    subBreeds.length
      ? subBreeds.map((subBreed) => ({
          name: `${subBreed} ${breed}`,
          endpoint: `${breed}/${subBreed}`
        }))
      : [{ name: breed, endpoint: breed }]
  );
}

async function fetchDogPets() {
  const breedResponse = await fetch(DOG_BREEDS_API);
  if (!breedResponse.ok) throw new Error("Dog breed service is unavailable.");
  const breedData = await breedResponse.json();
  if (breedData.status !== "success") throw new Error("Could not load dog breeds.");

  const breedProfiles = getDogBreedNames(breedData.message);
  const selectedBreeds = breedProfiles
    .sort(() => Math.random() - 0.5)
    .slice(0, PET_COUNT);
  const dogResults = await Promise.allSettled(selectedBreeds.map(async (breed) => {
    const imageResponse = await fetch(`https://dog.ceo/api/breed/${breed.endpoint}/images/random/1`);
    if (!imageResponse.ok) throw new Error(`Could not load a ${breed.name} photo.`);
    const imageData = await imageResponse.json();
    if (imageData.status !== "success" || !imageData.message) {
      throw new Error(`No photo available for ${breed.name}.`);
    }
    const image = Array.isArray(imageData.message) ? imageData.message[0] : imageData.message;
    if (!image) throw new Error(`No photo available for ${breed.name}.`);
    return {
      id: `dog-${breed.endpoint}`,
      name: titleCase(breed.name),
      category: "dog",
      breed: titleCase(breed.name),
      image,
      description: `A ${titleCase(breed.name)} breed profile, with a photo from the Dog CEO public image API. Contact our team to learn about real pets currently available for adoption.`,
      details: ["Breed profile", "Age not provided", "Ask about adoption"]
    };
  }));
  return dogResults
    .filter((result) => result.status === "fulfilled")
    .map((result) => result.value);
}

async function fetchCatPets() {
  const response = await fetch(CAT_GALLERY_API);
  if (!response.ok) throw new Error("Cat photo service is unavailable.");
  const galleryData = await response.json();
  if (!Array.isArray(galleryData) || galleryData.length === 0) {
    throw new Error("No cat photos are available.");
  }

  const catResults = await Promise.allSettled(galleryData.map(async (cat, index) => {
    if (!cat.id) throw new Error("A cat photo is missing its identifier.");
    const tags = Array.isArray(cat.tags)
      ? cat.tags.filter((tag) => typeof tag === "string" && tag.trim())
      : [];
    const meaningfulTags = tags.filter((tag) => tag.toLowerCase() !== "cat");
    const name = meaningfulTags.length
      ? `${titleCase(meaningfulTags.slice(0, 2).join(" "))} Cat`
      : `Cat ${cat.id.slice(-4)}`;
    const image = `https://cataas.com/cat/${encodeURIComponent(cat.id)}?width=600&height=600&fit=cover`;
    return {
      id: `cat-${cat.id}-${index}`,
      name,
      category: "cat",
      breed: tags.length ? `Gallery tags: ${tags.slice(0, 3).map(titleCase).join(", ")}` : "Community cat photo",
      image,
      description: `A cat photo from the public Cataas gallery${tags.length ? `, tagged ${tags.slice(0, 4).join(", ")}` : ""}. This gallery does not provide adoption status; contact our team to learn about real cats currently available.`,
      details: [...(tags.length ? tags.slice(0, 2).map(titleCase) : ["Community photo"]), "Age not provided", "Ask about adoption"]
    };
  }));
  return catResults
    .filter((result) => result.status === "fulfilled")
    .map((result) => result.value);
}

function renderLoading() {
  petGrid.innerHTML = Array.from({ length: 8 }, () => '<div class="pet-card-skeleton" aria-hidden="true"></div>').join("");
  emptyState.hidden = true;
  apiStatus.textContent = "Meeting the pets…";
}

async function loadPets() {
  renderLoading();
  const [dogsResult, catsResult] = await Promise.allSettled([
    fetchDogPets(),
    fetchCatPets()
  ]);
  const errors = [];
  pets = [];

  if (dogsResult.status === "fulfilled") pets.push(...dogsResult.value);
  else errors.push("dog profiles");
  if (catsResult.status === "fulfilled") pets.push(...catsResult.value);
  else errors.push("cat profiles");

  if (pets.length) {
    apiStatus.textContent = errors.length
      ? `Showing public pet profiles. Some ${errors.join(" and ")} could not be loaded.`
      : `Showing ${pets.length} pet profiles from public image and breed APIs. These are not live shelter listings.`;
  } else {
    apiStatus.textContent = "We couldn't reach the pet services right now. Please check your connection and try again.";
  }
  renderPets();
}

function getVisiblePets() {
  const query = searchInput.value.trim().toLocaleLowerCase();
  const visible = pets.filter((pet) => {
    const matchesCategory = activeCategory === "all" || pet.category === activeCategory;
    const matchesSearch = `${pet.name} ${pet.breed}`.toLocaleLowerCase().includes(query);
    return matchesCategory && matchesSearch;
  });
  visible.sort((a, b) => {
    const result = a.name.localeCompare(b.name);
    return sortSelect.value === "name-desc" ? -result : result;
  });
  return visible;
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function renderPets() {
  const visiblePets = getVisiblePets();
  petGrid.innerHTML = visiblePets.map((pet) => `
    <article class="pet-card" tabindex="0" role="button" data-pet-id="${escapeHTML(pet.id)}" aria-label="View details for ${escapeHTML(pet.name)}">
      <div class="pet-card-image">
        <img src="${escapeHTML(pet.image)}" alt="${escapeHTML(pet.name)}" loading="lazy">
        <span class="pet-kind">${escapeHTML(pet.category)}</span>
      </div>
      <div class="pet-card-copy">
        <h3>${escapeHTML(pet.name)}</h3>
        <p>${escapeHTML(pet.breed)}</p>
        <div class="pet-card-meta"><span>${pet.category === "dog" ? "Breed profile" : "Photo profile"}</span><span>Details ↗</span></div>
      </div>
    </article>
  `).join("");
  const emptyTitle = emptyState.querySelector("h3");
  const emptyDescription = emptyState.querySelector("p");
  if (activeCategory === "other") {
    emptyTitle.textContent = "No other-pet profiles in these sources";
    emptyDescription.textContent = "The connected public APIs currently provide dog and cat data. Contact our team for adoption options for other animals.";
  } else {
    emptyTitle.textContent = "No pets found just yet";
    emptyDescription.textContent = pets.length
      ? "Try another search or category. Your perfect match is out there."
      : "Pet services could not be reached. Please refresh and try again.";
  }
  emptyState.hidden = visiblePets.length > 0;
  petGrid.hidden = visiblePets.length === 0;
}

function showPetDetails(pet) {
  if (!pet) return;
  const details = pet.details.map((detail) => `<span>${escapeHTML(detail)}</span>`).join("");
  dialogContent.innerHTML = `
    <img class="dialog-image" src="${escapeHTML(pet.image)}" alt="${escapeHTML(pet.name)}">
    <div class="dialog-copy">
      <span class="eyebrow">${pet.category === "dog" ? "Dog breed profile" : "Community cat photo"}</span>
      <h2 id="dialog-title">${escapeHTML(pet.name)}</h2>
      <p>${escapeHTML(pet.description)}</p>
      <div class="dialog-facts">${details}</div>
      <a class="button button-dark" href="mailto:hello@pawfect.org?subject=${encodeURIComponent(`I'd love to learn about ${pet.name}`)}">Ask about this pet <span aria-hidden="true">↗</span></a>
    </div>
  `;
  petDialog.showModal();
}

function showToast(message, isError) {
  window.clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.toggle("is-error", Boolean(isError));
  toast.classList.add("is-visible");
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 3200);
}

categoryTabs.addEventListener("click", (event) => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  activeCategory = button.dataset.category;
  categoryTabs.querySelectorAll(".category-tab").forEach((tab) => {
    const selected = tab === button;
    tab.classList.toggle("is-active", selected);
    tab.setAttribute("aria-pressed", String(selected));
  });
  renderPets();
});

searchInput.addEventListener("input", renderPets);
sortSelect.addEventListener("change", renderPets);
document.querySelector(".refresh-button").addEventListener("click", loadPets);
document.querySelector(".clear-filters").addEventListener("click", () => {
  searchInput.value = "";
  activeCategory = "all";
  categoryTabs.querySelectorAll(".category-tab").forEach((tab) => {
    const selected = tab.dataset.category === "all";
    tab.classList.toggle("is-active", selected);
    tab.setAttribute("aria-pressed", String(selected));
  });
  renderPets();
});

petGrid.addEventListener("click", (event) => {
  const card = event.target.closest(".pet-card");
  if (card) showPetDetails(pets.find((pet) => pet.id === card.dataset.petId));
});
petGrid.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" && event.key !== " ") return;
  const card = event.target.closest(".pet-card");
  if (!card) return;
  event.preventDefault();
  showPetDetails(pets.find((pet) => pet.id === card.dataset.petId));
});

document.querySelector(".dialog-close").addEventListener("click", () => petDialog.close());
petDialog.addEventListener("click", (event) => {
  if (event.target === petDialog) petDialog.close();
});
petDialog.addEventListener("close", () => { dialogContent.innerHTML = ""; });
dialogContent.addEventListener("click", (event) => {
  if (event.target.closest('a[href^="mailto:"]')) {
    showToast("Your email app will open with a note to our team.");
  }
});

const menuToggle = document.querySelector(".menu-toggle");
const navLinks = document.querySelector(".nav-links");
menuToggle.addEventListener("click", () => {
  const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!isExpanded));
  menuToggle.setAttribute("aria-label", isExpanded ? "Open navigation menu" : "Close navigation menu");
  navLinks.classList.toggle("is-open", !isExpanded);
});
navLinks.addEventListener("click", (event) => {
  if (event.target.closest("a")) {
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation menu");
    navLinks.classList.remove("is-open");
  }
});

const slides = Array.from(document.querySelectorAll(".feature-slide"));
const dots = Array.from(document.querySelectorAll(".carousel-dot"));
const carouselTrack = document.querySelector(".carousel-track");
const carousel = document.querySelector(".carousel");
const pauseButton = document.querySelector(".autoplay-toggle");
let activeSlide = 0;
let autoplayPaused = false;
let carouselTimer;

function setActiveSlide(index) {
  activeSlide = (index + slides.length) % slides.length;
  const isMobile = window.matchMedia("(max-width: 700px)").matches;
  slides.forEach((slide, slideIndex) => {
    const isActive = slideIndex === activeSlide;
    slide.classList.toggle("is-active", isActive);
    slide.setAttribute("aria-hidden", String(isMobile && !isActive));
  });
  dots.forEach((dot, dotIndex) => {
    const isActive = dotIndex === activeSlide;
    dot.classList.toggle("is-active", isActive);
    if (isActive) dot.setAttribute("aria-current", "true");
    else dot.removeAttribute("aria-current");
  });
  if (isMobile) {
    const slideWidth = slides[0].getBoundingClientRect().width;
    const gap = Number.parseFloat(getComputedStyle(carouselTrack).columnGap) || 14;
    carouselTrack.style.transform = `translateX(-${activeSlide * (slideWidth + gap)}px)`;
  } else {
    carouselTrack.style.transform = "";
  }
}

function startCarouselAutoplay() {
  window.clearInterval(carouselTimer);
  if (!autoplayPaused) carouselTimer = window.setInterval(() => setActiveSlide(activeSlide + 1), 5000);
}

document.querySelector(".carousel-prev").addEventListener("click", () => {
  setActiveSlide(activeSlide - 1);
  startCarouselAutoplay();
});
document.querySelector(".carousel-next").addEventListener("click", () => {
  setActiveSlide(activeSlide + 1);
  startCarouselAutoplay();
});
dots.forEach((dot, index) => dot.addEventListener("click", () => {
  setActiveSlide(index);
  startCarouselAutoplay();
}));
pauseButton.addEventListener("click", () => {
  autoplayPaused = !autoplayPaused;
  pauseButton.setAttribute("aria-pressed", String(autoplayPaused));
  pauseButton.querySelector(".autoplay-icon").textContent = autoplayPaused ? "▶" : "Ⅱ";
  pauseButton.lastElementChild.textContent = autoplayPaused ? "Resume slideshow" : "Pause slideshow";
  startCarouselAutoplay();
});
carousel.addEventListener("mouseenter", () => window.clearInterval(carouselTimer));
carousel.addEventListener("mouseleave", startCarouselAutoplay);
carousel.addEventListener("focusin", () => window.clearInterval(carouselTimer));
carousel.addEventListener("focusout", startCarouselAutoplay);
window.addEventListener("resize", () => setActiveSlide(activeSlide));

document.querySelector(".current-year").textContent = new Date().getFullYear();
setActiveSlide(activeSlide);
loadPets();
startCarouselAutoplay();
