document.addEventListener("DOMContentLoaded", () => {
    // 1. 현재 어떤 페이지에 있는지 식별
    const isGamePage = document.getElementById("emotion-choices-grid") !== null;
    const isResultPage = document.getElementById("cards-grid") !== null;

    // 감정 데이터 및 문제 데이터를 보관할 글로벌 변수
    let emotionsDict = {};
    let questionsList = [];
    let currentQuestions = [];
    
    // 게임 진행 상태 변수
    let currentIndex = 0;
    let scoreEmotions = 0;
    let scoreExpressions = 0;
    let playedEmotionIds = new Set();
    let correctEmotionCategories = {}; // 카테고리별 맞힌 개수

    if (isGamePage) {
        initGame();
    } else if (isResultPage) {
        initResult();
    }

    // ==========================================
    // 클라이언트 사이드 CSV 파서 (백엔드 없이 브라우저 내 구동)
    // ==========================================
    function parseCSV(csvText) {
        const lines = csvText.split(/\r?\n/);
        if (lines.length === 0) return {};
        
        const headers = lines[0].split(',');
        const result = {};
        
        for (let i = 1; i < lines.length; i++) {
            const line = lines[i].trim();
            if (!line) continue;
            
            // 쉼표로 분할하되 큰따옴표 안의 쉼표는 하나로 묶어 파싱하는 정규식
            const matches = line.match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) || [];
            const values = matches.map(val => val.replace(/^"|"$/g, '').trim());
            
            if (values.length === 0) continue;
            
            const row = {};
            headers.forEach((header, index) => {
                let val = values[index] || '';
                if (header === 'valence' || header === 'arousal') {
                    val = parseInt(val, 10) || 3;
                }
                row[header] = val;
            });
            
            if (row.id) {
                result[row.id] = row;
            }
        }
        return result;
    }

    // ==========================================
    // 게임 진행 화면 (game.html) 관련 로직
    // ==========================================
    async function initGame() {
        try {
            // 정적 경로로부터 파일들을 fetch (CORS 우회를 위해 로컬 웹서버가 띄워져 있어야 함)
            const [emotionsRes, questionsRes] = await Promise.all([
                fetch('data/emotions.csv'),
                fetch('data/questions.json')
            ]);
            
            const csvText = await emotionsRes.text();
            emotionsDict = parseCSV(csvText);
            questionsList = await questionsRes.json();

            if (questionsList.length === 0) {
                document.getElementById("situation-text").textContent = "문제를 불러올 수 없습니다. data/questions.json 파일을 확인해주세요.";
                return;
            }

            // 문제 랜덤 셔플 후 최대 10개 선택
            currentQuestions = shuffleArray([...questionsList]).slice(0, 10);
            
            // 첫 번째 문제 출력
            renderQuestion();
        } catch (error) {
            console.error("데이터 로딩 오류:", error);
            document.getElementById("situation-text").textContent = "데이터를 로드하는 도중 오류가 발생했습니다. (주의: 로컬에서 서버 없이 실행 중인 경우 CORS 보안 오류가 발생할 수 있습니다.)";
        }
    }

    function renderQuestion() {
        const question = currentQuestions[currentIndex];
        
        // 1. 진행도 업데이트
        document.getElementById("current-question-num").textContent = `문제 ${currentIndex + 1} / ${currentQuestions.length}`;
        const progressPercent = ((currentIndex) / currentQuestions.length) * 100;
        document.getElementById("game-progress-bar").style.width = `${progressPercent}%`;
        
        // 실시간 점수판 업데이트
        updateScoreBoard();

        // 2. 피드백 패널 및 다음 버튼 초기화
        const feedbackPanel = document.getElementById("feedback-panel");
        feedbackPanel.style.display = "none";
        
        const nextBtn = document.getElementById("next-question-btn");
        nextBtn.style.display = "none";
        nextBtn.disabled = true;

        // 3. 상황 텍스트 세팅
        document.getElementById("situation-text").textContent = question.situation;

        // 4. 감정 4지선다 카드 세팅
        const choicesGrid = document.getElementById("emotion-choices-grid");
        choicesGrid.innerHTML = "";

        question.choices.forEach(emotionId => {
            const emotion = emotionsDict[emotionId];
            if (!emotion) return;

            const choiceCard = document.createElement("div");
            choiceCard.className = "choice-card";
            choiceCard.dataset.id = emotionId;
            choiceCard.textContent = emotion.korean;
            
            // 카드 클릭 이벤트 추가
            choiceCard.addEventListener("click", () => selectEmotion(choiceCard, emotionId, question));
            choicesGrid.appendChild(choiceCard);
        });
    }

    // 감정 선택 시 처리
    function selectEmotion(selectedCard, selectedId, question) {
        const cards = document.querySelectorAll("#emotion-choices-grid .choice-card");
        cards.forEach(card => {
            card.style.pointerEvents = "none"; // 클릭 방지
        });

        const correctId = question.correct_emotion_id;
        const correctEmotion = emotionsDict[correctId];
        
        playedEmotionIds.add(correctId);

        const feedbackHeader = document.getElementById("feedback-header");
        
        if (selectedId === correctId) {
            selectedCard.classList.add("correct");
            feedbackHeader.className = "feedback-header success";
            feedbackHeader.innerHTML = "<span>🎉</span> 좋아요! 정답이에요!";
            scoreEmotions++;
            
            const category = correctEmotion.category || "기본감정";
            correctEmotionCategories[category] = (correctEmotionCategories[category] || 0) + 1;
        } else {
            selectedCard.classList.add("incorrect");
            feedbackHeader.className = "feedback-header fail";
            feedbackHeader.innerHTML = "<span>💡</span> 괜찮아요, 같이 알아볼까요?";
            
            cards.forEach(card => {
                if (card.dataset.id === correctId) {
                    card.classList.add("correct");
                }
            });
        }

        // 감정 상세 내용 표시
        document.getElementById("emotion-explanation").textContent = correctEmotion.child_explanation;
        document.getElementById("emotion-signal").textContent = correctEmotion.body_signal;
        document.getElementById("emotion-urge").textContent = correctEmotion.action_urge;
        document.getElementById("emotion-why").textContent = question.why;

        // 감정지도 배치 계산
        const valence = correctEmotion.valence || 3;
        const arousal = correctEmotion.arousal || 3;
        const leftPercent = ((valence - 1) / 4) * 80 + 10;
        const topPercent = ((5 - arousal) / 4) * 80 + 10;

        const pointer = document.getElementById("emotion-pointer");
        pointer.style.left = `${leftPercent}%`;
        pointer.style.top = `${topPercent}%`;
        document.getElementById("pointer-label").textContent = correctEmotion.korean;

        // 표현 연습 렌더링
        renderExpressionPractice(question);

        // 피드백 패널 서서히 노출
        const feedbackPanel = document.getElementById("feedback-panel");
        feedbackPanel.style.display = "block";
        feedbackPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    // 표현 연습 세팅
    function renderExpressionPractice(question) {
        const expressionSection = document.getElementById("expression-choice-list");
        expressionSection.innerHTML = "";
        
        const feedbackText = document.getElementById("expression-feedback-text");
        feedbackText.style.display = "none";

        question.expression_choices.forEach((exprText, index) => {
            const exprCard = document.createElement("div");
            exprCard.className = "expression-choice-card";
            exprCard.textContent = exprText;
            
            exprCard.addEventListener("click", () => {
                const exprCards = document.querySelectorAll(".expression-choice-card");
                exprCards.forEach(c => c.style.pointerEvents = "none");

                if (index === question.correct_expression_index) {
                     exprCard.classList.add("correct");
                     feedbackText.className = "expression-feedback";
                     feedbackText.style.color = "var(--color-success-dark)";
                     feedbackText.innerHTML = `<span>✨</span> <strong>대단해요!</strong> 이렇게 말하면 상대방과 다투지 않고 내 마음을 예쁘게 전달할 수 있어요.`;
                     scoreExpressions++;
                 } else {
                     exprCard.classList.add("incorrect");
                     exprCards[question.correct_expression_index].classList.add("correct");
                     feedbackText.className = "expression-feedback";
                     feedbackText.style.color = "#c9184a";
                     const correctText = question.expression_choices[question.correct_expression_index];
                     feedbackText.innerHTML = `<span>💡</span> <strong>아쉬워요!</strong> 이 상황에서는 초록색 카드인 <strong>"${correctText}"</strong> 라고 말하는 것이 더 예쁜 표현이에요.`;
                 }
                
                updateScoreBoard();
                feedbackText.style.display = "flex";
                
                const nextBtn = document.getElementById("next-question-btn");
                nextBtn.style.display = "inline-flex";
                nextBtn.disabled = false;
                nextBtn.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            });

            expressionSection.appendChild(exprCard);
        });
    }

    function updateScoreBoard() {
        const scoreElem = document.getElementById("current-score");
        if (scoreElem) {
            scoreElem.textContent = `맞힌 감정: ${scoreEmotions} | 표현 연습: ${scoreExpressions}`;
        }
    }

    // 다음 문제 클릭 시 이벤트 처리
    const nextQuestionBtn = document.getElementById("next-question-btn");
    if (nextQuestionBtn) {
        nextQuestionBtn.addEventListener("click", () => {
            currentIndex++;
            if (currentIndex < currentQuestions.length) {
                renderQuestion();
            } else {
                // 세션 스토리지에 결과 저장
                sessionStorage.setItem("total_questions", currentQuestions.length);
                sessionStorage.setItem("score_emotions", scoreEmotions);
                sessionStorage.setItem("score_expressions", scoreExpressions);
                sessionStorage.setItem("played_emotion_ids", JSON.stringify(Array.from(playedEmotionIds)));
                sessionStorage.setItem("correct_categories", JSON.stringify(correctEmotionCategories));
                
                // 정적 HTML 페이지 리다이렉트
                window.location.href = "result.html";
            }
        });
    }

    // ==========================================
    // 결과 대시보드 화면 (result.html) 관련 로직
    // ==========================================
    async function initResult() {
        const total = sessionStorage.getItem("total_questions") || "10";
        const emotionsScore = sessionStorage.getItem("score_emotions") || "0";
        const expressionsScore = sessionStorage.getItem("score_expressions") || "0";
        const playedIds = JSON.parse(sessionStorage.getItem("played_emotion_ids") || "[]");
        const correctCategories = JSON.parse(sessionStorage.getItem("correct_categories") || "{}");

        document.getElementById("total-questions-val").textContent = total;
        document.getElementById("correct-emotions-val").textContent = emotionsScore;
        document.getElementById("correct-expressions-val").textContent = expressionsScore;

        try {
            // 정적 경로로부터 CSV 파일 로드
            const emotionsRes = await fetch('data/emotions.csv');
            const csvText = await emotionsRes.text();
            emotionsDict = parseCSV(csvText);

            // 1. 가장 많이 맞힌 감정 뱃지 렌더링
            const topEmotionsBox = document.getElementById("top-emotions-box");
            const topEmotionsList = document.getElementById("top-emotions-list");
            
            let maxCount = 0;
            let bestCategories = [];
            for (const cat in correctCategories) {
                if (correctCategories[cat] > maxCount) {
                    maxCount = correctCategories[cat];
                    bestCategories = [cat];
                } else if (correctCategories[cat] === maxCount && maxCount > 0) {
                    bestCategories.push(cat);
                }
            }

            if (bestCategories.length > 0) {
                topEmotionsList.innerHTML = "";
                bestCategories.forEach(cat => {
                    const badge = document.createElement("span");
                    badge.className = "top-emotion-badge";
                    badge.textContent = `🎯 ${cat}`;
                    topEmotionsList.appendChild(badge);
                });
                topEmotionsBox.style.display = "block";
            }

            // 2. 도감 그리드 렌더링
            const cardsGrid = document.getElementById("cards-grid");
            cardsGrid.innerHTML = "";

            if (playedIds.length === 0) {
                cardsGrid.innerHTML = "<p style='grid-column: 1/-1; text-align:center; color:var(--color-text-light);'>오늘 획득한 감정 카드가 아직 없습니다. 다시 게임을 진행해 주세요!</p>";
                return;
            }

            playedIds.forEach(id => {
                const emotion = emotionsDict[id];
                if (!emotion) return;

                const cardItem = document.createElement("div");
                cardItem.className = "emotion-card-item";
                cardItem.innerHTML = `
                    <div class="card-item-category">${emotion.category}</div>
                    <div class="card-item-korean">${emotion.korean}</div>
                    <div class="card-item-english">${emotion.english}</div>
                    <span class="card-item-badge">상세 보기</span>
                `;
                
                cardItem.addEventListener("click", () => openEmotionModal(emotion));
                cardsGrid.appendChild(cardItem);
            });

        } catch (e) {
            console.error("결과 화면 렌더링 오류:", e);
        }

        // 모달 닫기 바인딩
        const modalOverlay = document.getElementById("emotion-modal-overlay");
        const modalCloseBtn = document.getElementById("modal-close-btn");
        
        if (modalCloseBtn) {
            modalCloseBtn.addEventListener("click", () => {
                modalOverlay.style.display = "none";
            });
        }

        if (modalOverlay) {
            modalOverlay.addEventListener("click", (e) => {
                if (e.target === modalOverlay) {
                    modalOverlay.style.display = "none";
                }
            });
        }
    }

    // 상세 모달 팝업
    function openEmotionModal(emotion) {
        document.getElementById("modal-category").textContent = emotion.category;
        document.getElementById("modal-title").textContent = emotion.korean;
        document.getElementById("modal-subtitle").textContent = emotion.english;
        document.getElementById("modal-child-explanation").textContent = emotion.child_explanation;
        document.getElementById("modal-body-signal").textContent = emotion.body_signal;
        document.getElementById("modal-action-urge").textContent = emotion.action_urge;
        document.getElementById("modal-good-expression").textContent = `"${emotion.good_expression}"`;

        const modalOverlay = document.getElementById("emotion-modal-overlay");
        modalOverlay.style.display = "flex";
    }

    function shuffleArray(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
        return array;
    }
});
