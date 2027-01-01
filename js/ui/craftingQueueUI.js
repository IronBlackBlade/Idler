function renderCraftingActivity(container) {

  if (
    typeof getActiveCraftingQueueJob !==
    "function"
  ) {
    return;
  }

  const job =
    getActiveCraftingQueueJob();

  if (!job) {
    return;
  }

  const recipe = getCraftingJobRecipe(job);

  if (!recipe) {
    return;
  }

  const resultItem = items[recipe.resultItemId];
  const resultName = resultItem?.name || recipe.name;
  const isToolUpgrade =
    typeof isProfessionToolUpgradeRecipe === "function" &&
    isProfessionToolUpgradeRecipe(recipe) && Boolean(recipe.upgradeFromItemId);
  const completedCraftCount = Math.min(
    job.totalCraftCount,
    job.completedCraftCount,
  );
  const progress =
    typeof getCraftingQueueProgressPercent ===
      "function"
      ? getCraftingQueueProgressPercent()
      : 0;
  const remainingSeconds =
    typeof getCraftingQueueRemainingSeconds ===
      "function"
      ? getCraftingQueueRemainingSeconds()
      : 0;

  const currentCraftNumber = Math.min(
    Number(job.totalCraftCount) || 1,
    (Number(job.completedCraftCount) || 0) + 1,
  );


  const activity = document.createElement("section");
  activity.className = "crafting-activity";
  activity.classList.toggle(
    "is-tool-upgrade",
    isToolUpgrade,
  );
  activity.dataset.craftingActivity = "true";



  activity.innerHTML = `
    <div class="crafting-activity-header">
      <div>
        <span class="crafting-activity-label">
          ${isToolUpgrade ? "ULEPSZANIE NARZĘDZIA" : "AKTYWNA PRACA"}
        </span>
        <strong>${isToolUpgrade ? "🧰" : "⚒️"} ${resultName}</strong>
      </div>

      <span class="crafting-activity-count" data-crafting-activity-count>
        ${isToolUpgrade
      ? "Ranga " + resultItem.toolTier + "/" + PROFESSION_TOOL_MAX_TIER
      : "Ukończono " +
      completedCraftCount +
      "/" +
      job.totalCraftCount}
      </span>
    </div>

    <div class="crafting-activity-progress">
      <div
        class="crafting-activity-progress-fill"
        data-crafting-progress-fill
        style="width: ${progress}%;"
      ></div>
    </div>

    <div class="crafting-activity-footer">
      <span data-crafting-progress-text>
        ${isToolUpgrade
      ? "Trwa wzmacnianie przedmiotu"
      : "Wytwarzanie " + currentCraftNumber + " z " + job.totalCraftCount}
      </span>

      <strong data-crafting-time-remaining>
        ${isToolUpgrade ? "Do ukończenia: " : "Do końca partii: "}
        ${formatCraftingTime(remainingSeconds)}
      </strong>
    </div>

    <div class="crafting-activity-actions">
      <span
        data-crafting-total-queue-time
      >Łącznie: ${formatCraftingTime(
        typeof getCraftingTotalQueueRemainingSeconds === "function"
          ? getCraftingTotalQueueRemainingSeconds()
          : remainingSeconds,
      )}</span>
      <button
        type="button"
        class="crafting-queue-cancel"
        data-crafting-activity-cancel
      >Anuluj</button>
    </div>
  `;

  activity
    .querySelector("[data-crafting-activity-cancel]")
    .addEventListener("click", () => {
      if (cancelCraftingQueueJob(job.id)) {
        renderCrafting();
      }
    });

  container.appendChild(activity);
}

function enableCraftingQueueDragging(list) {
  let draggedRow = null;
  let dragHandle = null;
  let activePointerId = null;
  let dragStarted = false;
  list
    .querySelectorAll(".is-dragging")
    .forEach(row => {
      row.classList.remove("is-dragging");
    });

  function resetDragState() {
    if (draggedRow) {
      draggedRow.classList.remove(
        "is-dragging",
      );
    }

    if (
      dragHandle &&
      activePointerId !== null &&
      dragHandle.hasPointerCapture(
        activePointerId,
      )
    ) {
      dragHandle.releasePointerCapture(
        activePointerId,
      );
    }

    draggedRow = null;
    dragHandle = null;
    activePointerId = null;
    dragStarted = false;
  }

  list.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) {
      return;
    }

    const handle = event.target.closest(
      "[data-crafting-drag-handle]",
    );

    if (!handle || !list.contains(handle)) {
      return;
    }

    const row = handle.closest(
      "[data-crafting-job-id]",
    );

    if (!row || row.classList.contains("is-active")) {
      return;
    }

    event.preventDefault();

    draggedRow = row;
    dragHandle = handle;
    activePointerId = event.pointerId;

    dragHandle.setPointerCapture(activePointerId);

    dragStarted = true;
    draggedRow.classList.add("is-dragging");
  });

  list.addEventListener("pointermove", (event) => {
    if (
      !dragStarted ||
      event.pointerId !== activePointerId
    ) {
      return;
    }

    event.preventDefault();

    const listRectangle =
      list.getBoundingClientRect();

    const scrollEdgeSize = 45;
    const scrollStep = 10;

    const pointerNearTop =
      event.clientY <
      listRectangle.top + scrollEdgeSize;

    const pointerNearBottom =
      event.clientY >
      listRectangle.bottom - scrollEdgeSize;

    if (pointerNearTop) {
      list.scrollTop -= scrollStep;
    } else if (pointerNearBottom) {
      list.scrollTop += scrollStep;
    }

    const targetRows = Array.from(
      list.querySelectorAll(
        ".crafting-queue-item",
      ),
    );

    const targetRow = targetRows.find((row) => {
      if (row === draggedRow) {
        return false;
      }

      const rectangle =
        row.getBoundingClientRect();

      const pointerInsideHorizontally =
        event.clientX >= rectangle.left &&
        event.clientX <= rectangle.right;

      const pointerInsideVertically =
        event.clientY >= rectangle.top &&
        event.clientY <= rectangle.bottom;

      return (
        pointerInsideHorizontally &&
        pointerInsideVertically
      );
    }) || null;


    if (
      !targetRow ||
      targetRow === draggedRow ||
      !list.contains(targetRow)
    ) {

      return;
    }

    const targetMiddle =
      targetRow.getBoundingClientRect().top +
      targetRow.getBoundingClientRect().height / 2;

    const pointerIsBelowMiddle =
      event.clientY > targetMiddle;

    if (pointerIsBelowMiddle) {
      list.insertBefore(
        draggedRow,
        targetRow.nextSibling,
      );
    } else {
      list.insertBefore(
        draggedRow,
        targetRow,
      );
    }


  });

  list.addEventListener("pointerup", event => {
    if (event.pointerId !== activePointerId) {
      return;
    }

    const row = draggedRow;

    if (!row || !dragStarted) {
      resetDragState();
      return;
    }

    const movedJobId =
      row.dataset.craftingJobId;

    const currentRows = Array.from(
      list.querySelectorAll(
        "[data-crafting-job-id]",
      ),
    );

    const targetIndex =
      currentRows.indexOf(row);

    const canMove =
      Boolean(movedJobId) &&
      targetIndex >= 0;

    resetDragState();

    if (!canMove) {
      return;
    }

    const moved = moveCraftingQueueJob(
      movedJobId,
      targetIndex,
    );

    if (moved) {
      renderCrafting();
    }
  });

  list.addEventListener("pointercancel", () => {
    resetDragState();
  });
}

function renderCraftingQueue(container) {
  if (typeof getCraftingQueue !== "function") {
    return;
  }

  const queue = getCraftingQueue();

  /*
   * Zadanie nr 0 jest pokazane w kafelku „Aktywna praca”,
   * więc kolejka zawiera tylko oczekujące zadania.
   */
  if (queue.length <= 1) {
    return;
  }

  const panel = document.createElement("section");
  panel.className = "crafting-queue";

  const header = document.createElement("div");
  header.className = "crafting-queue-header";

  header.innerHTML = `
    <strong>📋 Kolejka prac</strong>
    <span>${queue.length - 1}</span>
  `;

  const list = document.createElement("div");
  list.className = "crafting-queue-list";

  queue.forEach((job, index) => {
    if (index === 0) {
      return;
    }

    const recipe =
      getCraftingJobRecipe(job);

    if (!recipe) {
      return;
    }

    const row = document.createElement("div");
    row.className = "crafting-queue-item";
    row.dataset.craftingJobId = job.id;
    row.dataset.craftingQueueIndex = String(index);

    row.classList.add(
      index === 0 ? "is-active" : "is-waiting",
    );

    const information =
      document.createElement("div");

    information.className =
      "crafting-queue-item-info";

    const name = document.createElement("strong");

    const isToolUpgrade =
      typeof isProfessionToolUpgradeRecipe === "function" &&
      isProfessionToolUpgradeRecipe(recipe) && Boolean(recipe.upgradeFromItemId);
    const resultItem =
      items[recipe.resultItemId];

    name.textContent = isToolUpgrade
      ? "Ulepsz: " + (resultItem?.name || recipe.name)
      : recipe.name;

    const status = document.createElement("span");

    status.textContent =
      index === 0
        ? isToolUpgrade
          ? "Aktualnie ulepszane"
          : "Aktualnie wytwarzane"
        : "Pozycja w kolejce";

    information.appendChild(status);
    information.appendChild(name);


    const positionBadge =
      document.createElement("div");

    positionBadge.className =
      "crafting-queue-number";

    positionBadge.textContent =
      index === 0
        ? isToolUpgrade
          ? "🧰"
          : "⚒️"
        : String(index);

    const sideStatus =
      document.createElement("div");

    sideStatus.className =
      "crafting-queue-side-status";

    if (index === 0) {
      const totalQueueSeconds =
        typeof getCraftingTotalQueueRemainingSeconds ===
          "function"
          ? getCraftingTotalQueueRemainingSeconds()
          : 0;

      sideStatus.dataset
        .craftingTotalQueueTime =
        "true";

      sideStatus.textContent =
        "Łącznie: " +
        formatCraftingTime(
          totalQueueSeconds,
        );
    } else {
      const resultPerCraft =
        getRecipeResultQuantity(recipe);

      const remainingCrafts = Math.max(
        0,
        job.totalCraftCount -
        job.completedCraftCount,
      );

      const remainingItems =
        remainingCrafts * resultPerCraft;

      sideStatus.textContent =
        "Pozostało: x" + remainingItems;
    }

    const cancelButton =
      document.createElement("button");

    cancelButton.type = "button";
    cancelButton.className =
      "crafting-queue-cancel";

    cancelButton.textContent = "Anuluj";

    cancelButton.addEventListener("click", () => {
      const canceled =
        cancelCraftingQueueJob(job.id);

      if (canceled) {
        renderCrafting();
      }
    });


    row.appendChild(information);

    if (index > 0) {
      const dragHandle = document.createElement("button");

      dragHandle.type = "button";
      dragHandle.className =
        "crafting-queue-drag-handle";

      dragHandle.dataset.craftingDragHandle = "true";
      dragHandle.textContent = "⠿";
      dragHandle.title = "Przytrzymaj i przeciągnij";

      dragHandle.setAttribute(
        "aria-label",
        "Przeciągnij zadanie " + recipe.name,
      );

      row.insertBefore(
        dragHandle,
        information,
      );
    }

    row.insertBefore(
      positionBadge,
      information,
    );

    row.appendChild(sideStatus);

    if (
      index > 0 &&
      typeof prioritizeCraftingQueueJob === "function"
    ) {
      const isPrioritized =
        player.crafting?.priorityJobId === job.id;

      const priorityButton =
        document.createElement("button");

      priorityButton.type = "button";
      priorityButton.className =
        "crafting-queue-priority";

      priorityButton.textContent = isPrioritized
        ? "⏫ Następne"
        : "⏫ Priorytet";

      priorityButton.title = isPrioritized
        ? "To zadanie zacznie się po dokończeniu bieżącego cyklu"
        : "Rozpocznij to zadanie po dokończeniu bieżącego cyklu";

      priorityButton.disabled = isPrioritized;

      priorityButton.addEventListener("click", () => {
        if (prioritizeCraftingQueueJob(job.id)) {
          renderCrafting();
        }
      });

      row.appendChild(priorityButton);
    }

    row.appendChild(cancelButton);
    list.appendChild(row);
  });

  enableCraftingQueueDragging(list);

  panel.appendChild(header);
  panel.appendChild(list);
  container.appendChild(panel);
}

function updateCraftingProgressUI() {
  const activity = document.querySelector("[data-crafting-activity]");

  if (
    !activity ||
    typeof getActiveCraftingQueueJob !==
    "function"
  ) {
    return;
  }

  const job =
    getActiveCraftingQueueJob();

  if (!job) {
    return;
  }

  const recipe =
    getCraftingJobRecipe(job);
  const resultItem = recipe
    ? items[recipe.resultItemId]
    : null;
  const isToolUpgrade = Boolean(
    recipe &&
    typeof isProfessionToolUpgradeRecipe === "function" &&
    isProfessionToolUpgradeRecipe(recipe) && Boolean(recipe.upgradeFromItemId),
  );

  const currentCraftNumber = Math.min(
    job.totalCraftCount,
    job.completedCraftCount + 1,
  );
  const progress = getCraftingQueueProgressPercent();
  const remainingSeconds = getCraftingQueueRemainingSeconds();
  const progressFill = activity.querySelector("[data-crafting-progress-fill]");
  const progressText = activity.querySelector("[data-crafting-progress-text]");
  const count = activity.querySelector("[data-crafting-activity-count]");
  const timeRemaining = activity.querySelector(
    "[data-crafting-time-remaining]",
  );

  if (progressFill) {
    progressFill.style.width = progress + "%";
  }

  if (progressText) {
    progressText.textContent = isToolUpgrade
      ? "Trwa wzmacnianie przedmiotu"
      : "Wytwarzanie " + currentCraftNumber + " z " + job.totalCraftCount;
  }

  if (count) {
    count.textContent = isToolUpgrade
      ? "Ranga " + resultItem.toolTier + "/" + PROFESSION_TOOL_MAX_TIER
      : currentCraftNumber + "/" + job.totalCraftCount;
  }

  if (timeRemaining) {
    timeRemaining.textContent =
      (isToolUpgrade ? "Do ukończenia: " : "Do końca partii: ") +
      formatCraftingTime(remainingSeconds);
  }

  const totalQueueTime =
    document.querySelector(
      "[data-crafting-total-queue-time]",
    );

  if (
    totalQueueTime &&
    typeof getCraftingTotalQueueRemainingSeconds ===
    "function"
  ) {
    totalQueueTime.textContent =
      "Łącznie: " +
      formatCraftingTime(
        getCraftingTotalQueueRemainingSeconds(),
      );
  }
}