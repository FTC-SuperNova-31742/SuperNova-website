const PAGE_FRAGMENTS = {
    home: "pages/home.html",
    about: "pages/about.html",
    team: "pages/meet-the-mentors.html",
    calendar: "pages/calendar.html",
    biobuzz: "pages/bio-buzz.html",
    resources: "pages/resources.html",
    contact: "pages/contact.html",
};

const UPCOMING_EVENTS_URL = "data/upcoming-events.json";
const ADMIN_WEB_APP_URL = "https://script.google.com/macros/s/AKfycbzK2UbQb6dhKJZa5NR-RstlESIKMdzR2SgtbEy-2ueLvVH74Ak9sigMNeWxrQ7eJ8v2bg/exec";

const MENTORS = [
    { name: "Tej Shah", role: "Head Coach", img: "assets/mugshots/Tej-Shah.jpg", description: "Tej Shah manages the entire team through logistics, meeting planning, and team guidance, while also guiding the software department." },
    { name: "Yutong Zhu", role: "Lead Software Mentor", img: "assets/mugshots/Yutong-Zhu.jpg", description: "Yutong Zhu guides the software department and teaches Java and block-based programming." },
    { name: "Leonardo Luna", role: "Mechanical Mentor", img: "assets/mugshots/Leonardo-Luna.jpg", description: "Leonardo Luna helps the mechanical department with fabrication and assembly of the robot." },
    { name: "Max Zamora", role: "Lead Mechanical Mentor", img: "assets/mugshots/MaxZAMORA.png", description: "Max Zamora ensures the mechanical department is well organized and helps with robot design and assembly." },
    { name: "Jayden Mendoza", role: "Lead Media Mentor", img: "assets/mugshots/Jayden Mendoza.png", description: "Jayden Mendoza ensures meetings and events are filmed, edits team videos, and also helps the software team." },
    { name: "Gavin Cook", role: "Operations Mentor", img: "assets/mugshots/Gavin-Cook.png", description: "Gavin Cook helps in any department where support is needed, especially when teams require additional assistance." },
    { name: "Jhon Odle", role: "Mechanical Mentor", img: "assets/mugshots/Jhon-Odle.png", description: "Jhon Odle assists the mechanical team with fabrication, assembly, and robot design, helping students develop their skills." },
];

function buildMentorCards(mentors = MENTORS) {
    const grid = document.getElementById("mentor-grid");

    if (!grid) {
        return;
    }

    grid.innerHTML = "";

    if (!document.getElementById("mentorDetailModal")) {
        const modal = document.createElement("div");
        modal.id = "mentorDetailModal";
        modal.className = "mentor-detail-modal";
        modal.hidden = true;
        modal.innerHTML = `
            <div class="mentor-detail-card" role="dialog" aria-modal="true" aria-labelledby="mentorDetailName">
                <button type="button" class="mentor-detail-close" aria-label="Close mentor details">&times;</button>
                <img class="mentor-detail-avatar" id="mentorDetailAvatar" alt="">
                <div>
                    <div class="team-role" id="mentorDetailRole"></div>
                    <h3 id="mentorDetailName"></h3>
                    <p id="mentorDetailDescription"></p>
                </div>
            </div>
        `;
        document.body.appendChild(modal);

        const closeModal = () => {
            modal.hidden = true;
            document.body.classList.remove("mentor-modal-open");
        };

        modal.querySelector(".mentor-detail-close").addEventListener("click", closeModal);
        modal.addEventListener("click", (event) => {
            if (event.target === modal) closeModal();
        });
        document.addEventListener("keydown", (event) => {
            if (event.key === "Escape" && !modal.hidden) closeModal();
        });
    }

    if (!mentors.length) {
        grid.innerHTML = '<p class="page-copy">Mentor profiles are not currently available.</p>';
        return;
    }

    for (const mentor of mentors) {
        const card = document.createElement("div");
        card.className = "team-card";

        let avatar;
        if (mentor.img) {
            avatar = document.createElement("img");
            avatar.className = "team-avatar";
            avatar.src = mentor.img;
            avatar.alt = mentor.name;
        } else {
            avatar = document.createElement("div");
            avatar.className = "team-avatar-initials";
            avatar.setAttribute("aria-label", mentor.name);
            avatar.textContent = mentor.name
                .split(" ")
                .map((part) => part[0])
                .join("");
        }

        const name = document.createElement("div");
        name.className = "team-name";
        name.textContent = mentor.name;

        const role = document.createElement("div");
        role.className = "team-role";
        role.textContent = mentor.role;

        card.append(avatar, name, role);

        if (mentor.description) {
            card.tabIndex = 0;
            card.setAttribute("role", "button");
            card.setAttribute("aria-label", `More about ${mentor.name}`);
            card.classList.add("team-card-interactive");

            const openMentorDetail = () => {
                const modal = document.getElementById("mentorDetailModal");
                document.getElementById("mentorDetailAvatar").src = mentor.img;
                document.getElementById("mentorDetailAvatar").alt = mentor.name;
                document.getElementById("mentorDetailRole").textContent = mentor.role;
                document.getElementById("mentorDetailName").textContent = mentor.name;
                document.getElementById("mentorDetailDescription").textContent = mentor.description;
                modal.hidden = false;
                document.body.classList.add("mentor-modal-open");
                modal.querySelector(".mentor-detail-close").focus();
            };

            card.addEventListener("click", openMentorDetail);
            card.addEventListener("keydown", (event) => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    openMentorDetail();
                }
            });
        }

        grid.appendChild(card);
    }
}

async function renderManagedMentors() {
    try {
        const response = await fetch(`${ADMIN_WEB_APP_URL}?action=mentors&_=${Date.now()}`, { cache: "no-store" });
        if (!response.ok) throw new Error("Could not load mentor profiles");
        const result = await response.json();
        if (!result || !Array.isArray(result.mentors)) throw new Error("Invalid mentor response");
        buildMentorCards(result.mentors);
    } catch (error) {
        console.warn("Could not load managed mentors:", error);
        buildMentorCards(MENTORS);
    }
}

function parseEventDate(value) {
    return new Date(`${value}T00:00:00`);
}

function formatEventDate(value) {
    const date = parseEventDate(value);

    return new Intl.DateTimeFormat("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
    }).format(date);
}

async function fetchManagedEvents() {
    try {
        const response = await fetch(`${ADMIN_WEB_APP_URL}?action=public_events&_=${Date.now()}`, { cache: "no-store" });
        if (!response.ok) throw new Error("Could not read managed events");
        const result = await response.json();
        if (result && Array.isArray(result.events)) return result.events;
    } catch (error) {
        console.warn("Could not load managed events:", error);
    }

    try {
        const response = await fetch(UPCOMING_EVENTS_URL, { cache: "no-store" });
        if (response.ok) return await response.json();
    } catch (error) {
        console.warn("Could not load fallback events:", error);
    }

    return [];
}

async function fetchManagedResources() {
    try {
        const response = await fetch(`${ADMIN_WEB_APP_URL}?action=resources&_=${Date.now()}`, { cache: "no-store" });
        if (!response.ok) throw new Error("Could not read managed resources");
        const result = await response.json();
        if (result && Array.isArray(result.resources)) return result.resources;
    } catch (error) {
        console.warn("Could not load managed resources:", error);
    }

    return [];
}

async function renderManagedAnnouncements() {
    const container = document.getElementById("home-announcements");
    if (!container) return;

    try {
        const response = await fetch(`${ADMIN_WEB_APP_URL}?action=public_announcements&_=${Date.now()}`, { cache: "no-store" });
        if (!response.ok) throw new Error("Could not load announcements");
        const result = await response.json();
        if (!result || !Array.isArray(result.announcements)) throw new Error("Invalid announcement response");

        container.replaceChildren();
        if (!result.announcements.length) {
            container.hidden = true;
            return;
        }

        result.announcements.forEach((announcement) => {
            const card = document.createElement("article");
            const title = document.createElement("h2");
            const message = document.createElement("p");
            card.className = "announcement-card";
            title.textContent = announcement.title;
            message.textContent = announcement.message;
            card.append(title, message);
            container.appendChild(card);
        });
        container.hidden = false;
    } catch (error) {
        console.warn("Could not load announcements:", error);
        container.hidden = true;
    }
}

async function renderManagedPageContent(pageName) {
    const page = document.getElementById(`page-${pageName}`);
    if (!page) return;

    try {
        const url = new URL(ADMIN_WEB_APP_URL);
        url.searchParams.set("action", "site_content");
        url.searchParams.set("page", pageName);
        url.searchParams.set("_", Date.now().toString());
        const response = await fetch(url.toString(), { cache: "no-store" });
        if (!response.ok) throw new Error("Could not load page content");
        const result = await response.json();
        if (!result || !Array.isArray(result.content)) throw new Error("Invalid page content response");

        const content = new Map(result.content.map((item) => [item.key, item.value]));
        page.querySelectorAll("[data-content-key]").forEach((element) => {
            if (content.has(element.dataset.contentKey)) {
                element.textContent = content.get(element.dataset.contentKey);
            }
        });
    } catch (error) {
        console.warn(`Could not load managed content for ${pageName}:`, error);
    }
}

async function renderManagedResources() {
    const grid = document.querySelector(".resources-grid");
    if (!grid) return;

    const resources = await fetchManagedResources();
    grid.querySelectorAll("[data-managed-resource]").forEach((card) => card.remove());

    resources.forEach((resource) => {
        const card = document.createElement("a");
        card.className = "resource-card";
        card.dataset.managedResource = "true";
        card.href = resource.url;
        card.target = "_blank";
        card.rel = "noopener noreferrer";

        const title = document.createElement("div");
        title.className = "resource-title";
        title.textContent = resource.title;

        const description = document.createElement("div");
        description.className = "resource-desc";
        description.textContent = resource.description || "Team resource";

        const tag = document.createElement("span");
        tag.className = "resource-tag";
        tag.textContent = resource.category;

        card.append(title, description, tag);
        grid.appendChild(card);
    });
}

async function renderUpcomingEvents() {
    const grid = document.getElementById("upcoming-events-grid");

    if (!grid) {
        return;
    }

    grid.innerHTML = '<div class="events-empty">Loading upcoming events.</div>';

    try {
        const events = await fetchManagedEvents();
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const upcomingEvents = events
            .filter((event) => event.visibility !== "Team Only")
            .map((event) => ({
                ...event,
                startDate: parseEventDate(event.date),
            }))
            .filter((event) => event.startDate >= today)
            .sort((first, second) => first.startDate - second.startDate);

        if (!upcomingEvents.length) {
            grid.innerHTML = '<div class="events-empty">No upcoming events are currently listed on the team calendar.</div>';
            return;
        }

        const cardsFragment = document.createDocumentFragment();

        upcomingEvents.forEach((event, index) => {
            const isNext = index === 0;
            const card = document.createElement("article");
            const badge = document.createElement("div");
            const date = document.createElement("div");
            const title = document.createElement("div");
            const meta = document.createElement("div");

            card.className = `event-card${isNext ? " event-card--next" : ""}`;

            badge.className = "event-badge";
            badge.textContent = isNext ? "Next up" : `Event ${index + 1}`;

            date.className = "event-date";
            date.textContent = formatEventDate(event.date);

            title.className = "event-title";
            title.textContent = event.title;

            meta.className = "event-meta";
            meta.textContent = `${event.allDay ? "All day" : "Scheduled time"}${event.location ? ` · ${event.location}` : ""}`;

            card.appendChild(badge);
            card.appendChild(date);
            card.appendChild(title);
            card.appendChild(meta);
            cardsFragment.appendChild(card);
        });

        grid.replaceChildren(cardsFragment);
    } catch (error) {
        console.error(error);
        grid.innerHTML = '<div class="events-empty">The upcoming-events list could not be loaded.</div>';
    }
}

async function loadFragment(pageName, fragmentPath) {
    const page = document.getElementById(`page-${pageName}`);

    if (!page) {
        return;
    }

    const response = await fetch(fragmentPath, { cache: "no-store" });

    if (!response.ok) {
        throw new Error(`Failed to load ${fragmentPath}`);
    }

    page.innerHTML = await response.text();
}

function refreshCalendarEmbed() {
    const calendar = document.getElementById("team-calendar");

    if (!calendar) {
        return;
    }

    const url = new URL(calendar.src);
    url.searchParams.set("refresh", Date.now().toString());
    calendar.src = url.toString();
}

function showPage(pageName) {
    const pages = document.querySelectorAll(".page");
    for (const page of pages) {
        page.classList.remove("active");
    }

    const links = document.querySelectorAll(".nav-links a");
    for (const link of links) {
        link.classList.remove("active");
    }

    const selectedPage = document.getElementById(`page-${pageName}`);
    const selectedLink = document.querySelector(`.nav-links a[data-page="${pageName}"]`);

    if (selectedPage) {
        selectedPage.classList.add("active");
    }

    if (selectedLink) {
        selectedLink.classList.add("active");
    }

    window.scrollTo({ top: 0, behavior: "smooth" });

    if (pageName === "calendar") {
        renderUpcomingEvents();
    }

    if (pageName === "home") {
        renderManagedAnnouncements();
        renderManagedPageContent(pageName);
    }

    if (["about", "biobuzz", "contact"].includes(pageName)) {
        renderManagedPageContent(pageName);
    }

    if (pageName === "team") {
        renderManagedMentors();
    }

    if (pageName === "resources") {
        renderManagedResources();
        renderManagedPageContent(pageName);
    }


    triggerReveal();
}

function triggerReveal() {
    setTimeout(() => {
        const elements = document.querySelectorAll(".page.active .reveal");
        for (const element of elements) {
            element.classList.add("visible");
        }
    }, 80);
}

function getPageNameFromHash() {
    const hash = window.location.hash.slice(1).toLowerCase();
    return hash && Object.hasOwn(PAGE_FRAGMENTS, hash) ? hash : "home";
}

function navigateTo(pageName) {
    // Update URL hash to sync page state with browser history
    if (pageName !== "home") {
        window.location.hash = pageName;
    } else {
        // Remove hash for home page (cleaner URL)
        window.history.pushState(null, "", window.location.pathname);
    }

    // showPage will be called by hashchange event listener
    // For home, manually call showPage since pushState doesn't trigger hashchange
    if (pageName === "home") {
        showPage(pageName);
    }
}

function wireNavigation() {
    const links = document.querySelectorAll(".nav-links a[data-page], .nav-logo[data-page]");

    for (const link of links) {
        link.addEventListener("click", (event) => {
            event.preventDefault();
            navigateTo(link.dataset.page);
        });
    }

    // Handle hash changes (from back/forward buttons or direct hash navigation)
    window.addEventListener("hashchange", () => {
        const pageName = getPageNameFromHash();
        showPage(pageName);
    });

    document.addEventListener("click", (event) => {
        if (event.target.closest("#calendar-refresh")) {
            refreshCalendarEmbed();
            renderUpcomingEvents();
        }
    });

    document.addEventListener("visibilitychange", () => {
        if (!document.hidden && getPageNameFromHash() === "calendar") {
            refreshCalendarEmbed();
            renderUpcomingEvents();
        }
    });
}

async function init() {
    wireNavigation();

    const fragmentEntries = Object.entries(PAGE_FRAGMENTS);
    const fragmentResults = await Promise.allSettled(
        fragmentEntries.map(([pageName, fragmentPath]) => loadFragment(pageName, fragmentPath))
    );

    fragmentResults.forEach((result, index) => {
        if (result.status === "rejected") {
            const [pageName, fragmentPath] = fragmentEntries[index];
            console.error(`Failed to load fragment "${pageName}" from "${fragmentPath}"`, result.reason);
        }
    });

    if (window.initScoutingApp) {
        window.initScoutingApp();
    }

    // Load the page based on the initial hash (enables deep-linking)
    const pageName = getPageNameFromHash();
    showPage(pageName);
}

document.addEventListener("DOMContentLoaded", () => {
    init().catch((error) => {
        console.error(error);
    });
});