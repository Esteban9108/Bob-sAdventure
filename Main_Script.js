"use strict;"


// Getting Elements from DOM
        const bob_canvas = document.getElementById("bob-canvas");
        const bobtcontext = bob_canvas.getContext("2d");
        const playerBobImg = document.getElementById("player-bob-sprite");
        const enemySprite = document.getElementById("enemy-sprite");
        const playBtn = document.getElementById("play-btn");
        const switchStyleBtn = document.getElementById("switch-style-btn");
        const arenaEl = document.getElementById("floating-elements-arena");
        const slotsEl = document.getElementById("selected-slots");
        const cancelBtn = document.getElementById("cancel-cast-btn");
        const castBtn = document.getElementById("cast-btn");
        const refreshBtn = document.getElementById("refresh-elements-btn");
        const enemyNameEl = document.getElementById("enemy-name");
        const battleview = document.getElementById("battle-text");
        const restartBtn = document.getElementById("restart-btn");
        const gameOverTitle = document.getElementById("game-over-title");
        const gameOverText = document.getElementById("game-over-text");

        // Constants
        const bob_styles = [
            "Bob Images/Fire bob.png",
            "Bob Images/Lighting Bob.png",
            "Bob Images/Nature Bob.png",
            "Bob Images/Water bob.png"
        ];
        const element_styles = [
            "Bob Images/fire element.png",
            "Bob Images/Lighting element.png",
            "Bob Images/Nature element.png",
            "Bob Images/Water element.png"
        ];
        const ENEMIES = [
            { name: "Dire Wolf", maxHp: 500, attack: "Bite", dmg: 18, src: "Bob Images/Wolf.png" },
            { name: "Goblin", maxHp: 450, attack: "Stab", dmg: 14, src: "Bob Images/Goblin.png" },
            { name: "The Big Rat", maxHp: 600, attack: "Gnaw", dmg: 16, src: "Bob Images/Rat.png" }
        ];

        const element_ids = ["fire", "lightning", "nature", "water"];
        const ELEMENT_DMG = { fire: 120, lightning: 150, water: 100 };
        const MAX_SELECTIONS = 2;
        const TOTAL_BUBBLES = 8;
        const PLAYER_MAX = 100;
        const TAUNT_URL = "https://genr8rs.com/api/Content/Fun/GameTauntGenerator?genr8rsUserId=1791924976.99656ace9af0f3479&_sInsultLevel=polite";
        

        // Let statments
        let bobStyleIndex = 0;
        let selectedBubbles = [];
        let floatingNodes = [];
        let floatAnimatedId = null;
        let playerHp = PLAYER_MAX;
        let enemyIndex = 0;
        let enemyHp = ENEMIES[0].maxHp;
        let phase = "player"; 
        let defeated = 0;

        // Main Pages: toggles the active class, the CSS hides the data-page except for .active.
        function showDataPage(pageName) {
            document.querySelectorAll("[data-page]").forEach(page => {
                page.classList.toggle("active", page.dataset.page === pageName);
            });
            syncBobSprites();
            if (pageName === "main-game") {
                createFloatingElements();
                syncSelectionUI();
            }
        }

        function syncBobSprites() {
            const currentSrc = bob_styles[bobStyleIndex];
            if (playerBobImg) playerBobImg.src = currentSrc;

            const img = new Image();
            img.onload = () =>{ //Changed this part to work with canvas.
                bobtcontext.clearRect(0, 0, bob_canvas.width, bob_canvas.height);
                bobtcontext.drawImage(img, 0, 0, bob_canvas.width, bob_canvas.height);

            };
            img.src = currentSrc
        }

        // bubbles
        function rollRandomElement() {
            const i = Math.floor(Math.random() * element_styles.length);
            return { id: element_ids[i], src: element_styles[i], label: element_ids[i] };
        }

        function createFloatingElements() {
            if (!arenaEl) return;
            arenaEl.innerHTML = "";
            floatingNodes = [];

            const width = Math.max(arenaEl.clientWidth, 280);
            const height = Math.max(arenaEl.clientHeight, 180);
            const bubbleSize = 54;

            for (let i = 0; i < TOTAL_BUBBLES; i++) {
                const rolled = rollRandomElement();
                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = "element-bubble";
                btn.innerHTML = `<img src="${rolled.src}" alt="${rolled.label}">`;

                const x = Math.random() * Math.max(width - bubbleSize - 8, 10) + 4;
                const y = Math.random() * Math.max(height - bubbleSize - 8, 10) + 4;
                const angle = Math.random() * Math.PI * 2; // Random direction from 0 to 360 degrees
                const speed = 0.6;

                btn.addEventListener("click", () => toggleBubbleSelection(i, rolled.id));
                arenaEl.appendChild(btn);

                // The instanceID is needed to tell the bubbles apart.
                floatingNodes.push({
                    instanceId: i,
                    elementId: rolled.id,
                    el: btn,
                    x, y,
                    vx: Math.cos(angle) * speed, //horizontal part of the direction
                    vy: Math.sin(angle) * speed, // vertical part of the direction
                    size: bubbleSize
                });
            }
        }

        function toggleBubbleSelection(instanceId, elementId) {
            if (phase !== "player") return;
            const idx = selectedBubbles.findIndex(bubble => bubble.instanceId === instanceId);
            //click again to deselect
            if (idx !== -1) selectedBubbles.splice(idx, 1);
            else if (selectedBubbles.length < MAX_SELECTIONS) selectedBubbles.push({ instanceId, elementId });
            syncSelectionUI();
        }

        /*This calls 60 times a second (60 fps). Moves the bubbles, checks to bounce off the edge
        and then asks for the next frame.*/
        function stepFloatingElements() {
            /*Each bubble stores four numbers (x, y, vx, vy). X and y is the positioning, vx and vy is how many pixels it moves per frame
            (v stands for velocity)*/
            if (!arenaEl) return;
            const width = arenaEl.clientWidth || 300;
            const height = arenaEl.clientHeight || 185;

            for (const node of floatingNodes) {
                //Then it adds the pixels to move to that location.
                node.x += node.vx;
                node.y += node.vy;

                //Note: the 4 means 4 px.
                if (node.x <= 4) { // If it hits the left edge, reverses the horizontal speed.
                    node.x = 4;
                    node.vx = Math.abs(node.vx);//Math.abs makes it a positive.
                } else if (node.x + node.size >= width - 4) {// If it hits the right edge, reverses the horizontal speed.
                    node.x = width - node.size - 4;
                    node.vx = -Math.abs(node.vx);
                }

                if (node.y <= 4) {//Hits the top, reverses vertical speed.
                    node.y = 4;
                    node.vy = Math.abs(node.vy);
                } else if (node.y + node.size >= height - 4) {
                    node.y = height - node.size - 4;
                    node.vy = -Math.abs(node.vy);//with the "-", the number becomes a negative.
                }

                //"some" asks if there is any items selected that match the id, and returns either true or false.
                const isSelected = selectedBubbles.some(bubble => bubble.instanceId === node.instanceId);

                //Change to 1.08 if selected, otherwise it stays at normal size.
                const scale = isSelected ? 1.08 : 1;

                //Places a button on the x and y, and scaling it. the z axis is set to zero.
                node.el.style.transform = `translate3d(${node.x}px, ${node.y}px, 0) scale(${scale})`;
            }
            //Main loop
            floatAnimatedId = requestAnimationFrame(stepFloatingElements);
        }

        function removeSelectedBubbles() {
            const used = new Set(selectedBubbles.map(b => b.instanceId));
            floatingNodes = floatingNodes.filter(node => {
                if (!used.has(node.instanceId)) return true;
                node.el.remove();
                return false;
            });
        }

        function cancelCast() {
            selectedBubbles = [];
            syncSelectionUI();
        }

        function syncSelectionUI() {
            for (const node of floatingNodes) {
                const isSelected = selectedBubbles.some(b => b.instanceId === node.instanceId);
                node.el.classList.toggle("selected", isSelected);
            }

            const slot0 = selectedBubbles[0] ? selectedBubbles[0].elementId.toUpperCase() : "Empty";
            const slot1 = selectedBubbles[1] ? selectedBubbles[1].elementId.toUpperCase() : "Empty";
            if (slotsEl) {
                slotsEl.innerHTML = `
                    <span class="slot-pill">Slot 1: ${slot0}</span>
                    <span class="slot-pill">Slot 2: ${slot1}</span>
                `;
            }

            if (castBtn) castBtn.disabled = phase !== "player" || selectedBubbles.length === 0;
        }

        // BATTLE CODE
        function currentEnemy() {
        return ENEMIES[enemyIndex];
        }

        //Writes the current enemy's name and image into the enemy slice
        function loadEnemy() {
            const enemy = currentEnemy();
            enemyHp = enemy.maxHp;
            if (enemyNameEl) enemyNameEl.textContent = enemy.name;
            if (enemySprite) enemySprite.src = enemy.src;
        }
        
        function paintHp() {
            const enemy = currentEnemy();
            const playerHpNum = document.getElementById("player-hp-num");
            const playerHpFill = document.getElementById("player-hp");
            const enemyHpText = document.getElementById("enemy-hp");
            if (playerHpNum) playerHpNum.textContent = playerHp + "/" + PLAYER_MAX;
            //Changes the playerHpfill in the CSS to match the player's hp.
            if (playerHpFill) playerHpFill.style.width = (playerHp / PLAYER_MAX * 100) + "%";
            if (enemyHpText) enemyHpText.textContent = enemyHp + "/" + enemy.maxHp;
            if (castBtn) castBtn.disabled = phase !== "player" || selectedBubbles.length === 0;
        }

        function wait(ms) {
            return new Promise(resolve => setTimeout(resolve, ms));
        }

        function nextEnemy() {
        defeated++;
        if (defeated >= 7) {
        return endFight("Bob is the strongest.", "You Win");
        }
        /* Modulo is used to keep a small cycle rather than a large if statment or for loop.
        This way, it will stay within 0 to 2 and update the enemyindex, which will then bring in the next enemy.*/
        enemyIndex = defeated % ENEMIES.length;
        loadEnemy();
        selectedBubbles = [];
        phase = "player";
        if (battleview) battleview.textContent = currentEnemy().name + " steps up.";
        syncSelectionUI();
        paintHp();
        }
        //Took from Zybooks
        function fetchTaunt() {
        return fetch(TAUNT_URL)
            .then(response => {
                console.log("status is " + response.status);
                return response.json();
            })
            .then(data => data._sResult)
            .catch(error => {
                console.log("Request failed", error);
                return "Thats all you got?";
            });
        }

        //Need async to use await.
        async function enemyTurn() {
            const enemy = currentEnemy();
            phase = "enemy"; // locks the player out until this function finishes.
            paintHp();
            if (battleview) battleview.textContent = enemy.name + "'s turn.";
            await wait(3000);
            playerHp = Math.max(0, playerHp - enemy.dmg);
            if (battleview) battleview.textContent = enemy.name + " hits Bob for " + enemy.dmg + ".";
            paintHp();
            await wait(3000);

            if (playerHp <= 0) return endFight("Bob is out.", "Game Over");

            const taunt = await fetchTaunt();
            if (battleview) battleview.textContent = taunt;
            await wait(3000);

            phase = "player";
            if (battleview) battleview.textContent = "Your turn.";
            paintHp();
        }

        async function castSpell() {
            if (phase !== "player" || selectedBubbles.length === 0) return;
            phase = "enemy";
            paintHp();

            const chosen = selectedBubbles.map(bubble => bubble.elementId);
            let dmg = 0;
            let heal = 0;
            for (const id of chosen) {
                if (id === "nature") heal += 40; //Nature never reads element_dmg
                else dmg += ELEMENT_DMG[id] || 50;
            }

            enemyHp = Math.max(0, enemyHp - dmg); // HP cannot go below 0
            playerHp = Math.min(PLAYER_MAX, playerHp + heal); //heal cannot go past 100

            let line = "Cast " + chosen.join(" + ");
            if (dmg) line += " for " + dmg;
            if (heal) line += ", healed " + heal;
            if (battleview) battleview.textContent = line;

            removeSelectedBubbles();
            cancelCast();
            paintHp();

            if (enemyHp <= 0) return nextEnemy();
            await wait(3000);
            enemyTurn();
        }

        //Everything here gets reset
        function restartGame() {
            defeated = 0;
            enemyIndex = 0;
            playerHp = PLAYER_MAX;
            phase = "player";
            selectedBubbles = [];
            loadEnemy();
            showDataPage("main-game");
            if (battleview) battleview.textContent = currentEnemy().name + " appears.";
            paintHp();
        }

        function endFight(title, line) {
            phase = "done";
            if (gameOverTitle) gameOverTitle.textContent = title;
            if (gameOverText) gameOverText.textContent = line;
            showDataPage("game-over");
        }

        // listeners
        if (playBtn) playBtn.addEventListener("click", () => showDataPage("main-game"));
        if (switchStyleBtn) {
            switchStyleBtn.addEventListener("click", () => {
                bobStyleIndex = (bobStyleIndex + 1) % bob_styles.length;
                syncBobSprites();
            });
        }

        //refresh clears the board and spends a turn. enemyturn sets the phase on its first line.
        if (refreshBtn) {
            refreshBtn.addEventListener("click", () => {
                if (phase !== "player") return;
                selectedBubbles = [];
                createFloatingElements();
                syncSelectionUI();
                if (battleview) battleview.textContent = "Elements refreshed!";
                enemyTurn();
            });
        }
        if (cancelBtn) cancelBtn.addEventListener("click", cancelCast);
        if (castBtn) castBtn.addEventListener("click", castSpell);
        if (restartBtn) restartBtn.addEventListener("click", restartGame);

        // start
        syncBobSprites();
        loadEnemy();
        createFloatingElements();
        syncSelectionUI();
        paintHp();
        floatAnimatedId = requestAnimationFrame(stepFloatingElements);