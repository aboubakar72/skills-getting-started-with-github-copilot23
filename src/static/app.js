document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");

  // Function to fetch activities from API
  async function fetchActivities() {
    try {
      const response = await fetch("/activities", { cache: "no-store" });
      const activities = await response.json();

      // Clear loading message
      activitiesList.innerHTML = "";
      activitySelect.querySelectorAll("option:not(:first-child)").forEach((option) => option.remove());

      // Populate activities list
      Object.entries(activities).forEach(([name, details]) => {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";

        const spotsLeft = details.max_participants - details.participants.length;

        activityCard.innerHTML = `
          <h4>${name}</h4>
          <p>${details.description}</p>
          <p><strong>Schedule:</strong> ${details.schedule}</p>
          <p><strong>Availability:</strong> ${spotsLeft} spots left</p>
        `;

        const participantsSection = document.createElement("div");
        participantsSection.className = "activity-participants";

        const participantsHeading = document.createElement("h5");
        participantsHeading.textContent = "Participants";
        participantsSection.appendChild(participantsHeading);

        if (details.participants.length > 0) {
          const participantsList = document.createElement("ul");
          details.participants.forEach((email) => {
            const participant = document.createElement("li");

            const participantEmail = document.createElement("span");
            participantEmail.textContent = email;
            participant.appendChild(participantEmail);

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.className = "delete-participant-button";
            deleteButton.setAttribute("aria-label", `Unregister ${email}`);
            deleteButton.title = "Unregister participant";
            deleteButton.innerHTML = `
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 7h16M10 11v6m4-6v6M5 7l1 14h12l1-14M9 7V4h6v3" />
              </svg>
            `;
            deleteButton.addEventListener("click", async () => {
              try {
                const response = await fetch(
                  `/activities/${encodeURIComponent(name)}/participants?email=${encodeURIComponent(email)}`,
                  { method: "DELETE" }
                );
                const result = await response.json();

                if (!response.ok) {
                  throw new Error(result.detail || "Failed to unregister participant.");
                }

                await fetchActivities();
                showMessage(result.message, "success");
              } catch (error) {
                const errorMessage = error instanceof Error
                  ? error.message
                  : "Failed to unregister participant. Please try again.";
                showMessage(errorMessage, "error");
                console.error("Error unregistering participant:", error);
              }
            });
            participant.appendChild(deleteButton);
            participantsList.appendChild(participant);
          });
          participantsSection.appendChild(participantsList);
        } else {
          const emptyMessage = document.createElement("p");
          emptyMessage.className = "participants-empty";
          emptyMessage.textContent = "No participants yet.";
          participantsSection.appendChild(emptyMessage);
        }

        activityCard.appendChild(participantsSection);
        activitiesList.appendChild(activityCard);

        // Add option to select dropdown
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      });
    } catch (error) {
      activitiesList.innerHTML = "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

  function showMessage(message, type) {
    messageDiv.textContent = message;
    messageDiv.className = type;
    messageDiv.classList.remove("hidden");

    setTimeout(() => {
      messageDiv.classList.add("hidden");
    }, 5000);
  }

  function addParticipantToCard(activityName, email) {
    const activityCard = Array.from(document.querySelectorAll(".activity-card"))
      .find((card) => card.querySelector("h4")?.textContent === activityName);

    if (!activityCard) {
      return;
    }

    const participantsSection = activityCard.querySelector(".activity-participants");
    const emptyMessage = participantsSection?.querySelector(".participants-empty");
    let participantsList = participantsSection?.querySelector("ul");

    if (!participantsList) {
      participantsList = document.createElement("ul");
      participantsSection?.appendChild(participantsList);
    }

    if (emptyMessage) {
      emptyMessage.remove();
    }

    if (![...participantsList.children].some((item) => item.textContent === email)) {
      const participant = document.createElement("li");
      const participantEmail = document.createElement("span");
      participantEmail.textContent = email;
      participant.appendChild(participantEmail);
      participantsList.appendChild(participant);
    }

    const availability = [...activityCard.querySelectorAll("p")]
      .find((paragraph) => paragraph.textContent.startsWith("Availability:"));

    if (availability) {
      const match = availability.textContent.match(/(\d+) spots left/);
      if (match) {
        const spotsLeft = Math.max(0, Number(match[1]) - 1);
        availability.innerHTML = `<strong>Availability:</strong> ${spotsLeft} spots left`;
      }
    }
  }

  // Handle form submission
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = document.getElementById("activity").value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
        }
      );

      const result = await response.json();

      if (response.ok) {
        signupForm.reset();
        addParticipantToCard(activity, email);
        await fetchActivities();
        showMessage(result.message, "success");
      } else {
        showMessage(result.detail || "An error occurred", "error");
      }
    } catch (error) {
      showMessage("Failed to sign up. Please try again.", "error");
      console.error("Error signing up:", error);
    }
  });

  // Initialize app
  fetchActivities();
});
