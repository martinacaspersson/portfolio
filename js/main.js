/* Mobilmeny: Menu/Close öppnar och stänger navigationen. */
const header = document.querySelector(".site-header");
const toggle = header.querySelector(".site-header__toggle");
const desktop = window.matchMedia("(min-width: 768px)");

function setMenu(open) {
  header.classList.toggle("is-open", open);
  toggle.setAttribute("aria-expanded", String(open));
  toggle.textContent = open ? "Close" : "Menu";
}

toggle.addEventListener("click", () => {
  setMenu(toggle.getAttribute("aria-expanded") !== "true");
});

// Stäng när man väljer en länk, trycker Escape eller går över till desktop
header.querySelectorAll(".site-nav__link").forEach((link) => {
  link.addEventListener("click", () => setMenu(false));
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && header.classList.contains("is-open")) {
    setMenu(false);
    toggle.focus();
  }
});

desktop.addEventListener("change", (event) => {
  if (event.matches) setMenu(false);
});

/* Portfolio-karusell (enligt annoteringen i Figma): går att scrolla fritt åt båda hållen,
   tre projekt som loopar utan slut, kortet i mitten visas till 100 % och övriga tonas ner.
   Klick eller tangentbordsfokus på ett kort i bakgrunden flyttar det till mitten.
   Mobil: pilar ovanför kortet stegar ett projekt i taget. */
const carousel = document.querySelector(".projects__carousel");

if (carousel) {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const arrows = document.querySelectorAll(".projects__arrow");
  const originals = [...carousel.children];
  const count = originals.length;

  // Kopior före och efter gör att karusellen aldrig tar slut. De döljs för skärmläsare.
  const copy = (card) => {
    const clone = card.cloneNode(true);
    clone.classList.add("is-clone");
    clone.setAttribute("aria-hidden", "true");
    clone.querySelectorAll("a, button").forEach((el) => el.setAttribute("tabindex", "-1"));
    clone.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
    return clone;
  };
  carousel.prepend(...originals.map(copy));
  carousel.append(...originals.map(copy));
  const cards = [...carousel.children];
  let active = -1;

  const offsetFor = (card) =>
    card.offsetLeft + card.offsetWidth / 2 - carousel.clientWidth / 2;

  const setActive = (index) => {
    if (index === active) return;
    active = index;
    cards.forEach((card, i) => {
      card.classList.toggle("is-active", i === index);
      card.classList.toggle("is-before", i < index);
      card.classList.toggle("is-after", i > index);
    });
  };

  const nearest = () => {
    const center = carousel.scrollLeft + carousel.clientWidth / 2;
    let best = 0;
    let distance = Infinity;
    cards.forEach((card, i) => {
      const d = Math.abs(card.offsetLeft + card.offsetWidth / 2 - center);
      if (d < distance) {
        distance = d;
        best = i;
      }
    });
    return best;
  };

  // Byt utan animation till originalkortet som ser likadant ut
  const jumpTo = (index) => {
    carousel.classList.add("is-jumping");
    setActive(index);
    carousel.scrollTo({ left: offsetFor(cards[index]), behavior: "instant" });
    requestAnimationFrame(() => {
      requestAnimationFrame(() => carousel.classList.remove("is-jumping"));
    });
  };

  const settle = () => {
    const index = nearest();
    const original = count + (((index - count) % count) + count) % count;
    if (index !== original) jumpTo(original);
    else setActive(index);
  };

  const goTo = (card) => {
    carousel.scrollTo({
      left: offsetFor(card),
      behavior: reduceMotion.matches ? "instant" : "smooth",
    });
  };

  let frame;
  carousel.addEventListener("scroll", () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => setActive(nearest()));
  }, { passive: true });

  if ("onscrollend" in window) {
    carousel.addEventListener("scrollend", settle);
  } else {
    let timer;
    carousel.addEventListener("scroll", () => {
      clearTimeout(timer);
      timer = setTimeout(settle, 150);
    }, { passive: true });
  }

  carousel.addEventListener("click", (event) => {
    const card = event.target.closest(".project-card");
    if (!card || card.classList.contains("is-active")) return;
    event.preventDefault();
    goTo(card);
  });

  carousel.addEventListener("focusin", (event) => {
    const card = event.target.closest(".project-card");
    if (card && !card.classList.contains("is-active")) goTo(card);
  });

  // Pilarna stegar ett kort; kopiorna på båda sidor gör att det alltid finns ett nästa
  arrows.forEach((arrow) => {
    arrow.addEventListener("click", () => {
      const target = cards[active + Number(arrow.dataset.direction)];
      if (target) goTo(target);
    });
  });

  window.addEventListener("resize", () => jumpTo(active));

  // Start: första projektet i mitten
  jumpTo(count);
}
