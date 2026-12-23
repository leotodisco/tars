const vscode = require('vscode');

/**
 * 
 */
const QUESTIONS = [
	{
		key: 'What is your programming experience level?',
		title: 'What is your programming experience level?',
		description: 'This helps TARS choos the right level of explanation for you.',
		options: [
			{ value: 'Beginner', description: 'I am learning programming fundamentals.' },
			{ value: 'Intermediate', description: 'I can build software and understand common patterns.' },
			{ value: 'Expert', description: 'I have deep knowledge of programming and software development.' },
			{ value: 'Mentor/Professional', description: 'I have experience mentoring others and working in professional environments.' }
		]
	},
	{
		key: 'What is your current role?',
		title: 'What is your current role?',
		description: 'This helps TARS understand your perspective and tailor its responses.',
		options: [
			{ value: 'Student', description: 'I am currently studying programming or computer science.' },
			{ value: 'Junior Developer', description: 'I am in the early stages of my programming career.' },
			{ value: 'Senior Developer', description: 'I have significant experience in software development.' },
			{ value: 'Researcher', description: 'I am using programming for research related to programming or computer science.' }
		]
	},
	{
		key: 'Why are you using this extension?',
		title: 'Why are you using this extension?',
		description: 'This helps TARS understand your goals and provide relevant assistance.',
		options: [
			{ value: 'To learn a language', description: 'I want to learn a new programming language or improve my skills.' },
			{ value: 'To boost productivity', description: 'I want to write code more efficiently and effectively.' },
			{ value: 'To prepare for an exam or interview', description: 'I am preparing for a programming-related exam or job interview.' },
			{ value: 'To write cleaner code', description: 'I want to improve the quality and maintainability of my code.' }
		]
	},
	{
		key: 'How do you prefer to receive explanations?',
		title: 'How do you prefer to receive explanations?',
		description: 'This helps TARS provide explanations in a style that suits you best.',
		options: [
			{ value: 'Short and direct', description: 'I prefer concise explanations that get straight to the point.' },
			{ value: 'Detailed and technical', description: 'I prefer in-depth explanations with technical details and examples.' }
		]
	},
	{
		key: 'Which languages do you mainly use?',
		title: 'Which languages do you mainly use?',
		description: 'This helps TARS provide language-specific assistance and examples.',
		options: [
			{ value: 'JavaScript', description: 'I primarily use JavaScript for my programming tasks.' },
			{ value: 'Python', description: 'I primarily use Python for my programming tasks.' },
			{ value: 'TypeScript', description: 'I primarily use TypeScript for my programming tasks.' },
			{ value: 'C++', description: 'I primarily use C++ for my programming tasks.' },
			{ value: 'Java', description: 'I primarily use Java for my programming tasks.' },
			{ value: 'Other', description: 'I primarily use a different programming language.' }
		]
	},
	{
		key: 'What is your main goal with this extension?',
		title: 'What is your main goal with this extension?',
		description: 'This helps TARS understand your objectives and provide relevant assistance.',
		options: [
			{ value: 'Learning new things', description: 'I want to expand my knowledge and learn new programming concepts.' },
			{ value: 'Saving time', description: 'I want to complete tasks more efficiently and save time.' },
			{ value: 'Better understanding my code', description: 'I want to gain a deeper understanding of my own code and its behavior.' },
			{ value: 'Getting real-time development help', description: 'I want immediate assistance while coding to overcome challenges.' }
		]
	},
	{
		key: 'What tone do you prefer from the assistant?',
		title: 'What tone do you prefer from the assistant?',
		description: 'This helps TARS communicate in a style that resonates with you.',
		options: [
			{ value: 'Friendly', description: 'I prefer a warm and approachable tone.' },
			{ value: 'Professional', description: 'I prefer a formal and professional tone.' },
			{ value: 'Neutral', description: 'I prefer a neutral and balanced tone without strong emotional cues.' }
		]
	}


]

function isAnswersComplete(answers) {
	if (!answers || typeof answers !== 'object' || Array.isArray(answers)) {
		return false;
	}

	return QUESTIONS.every(question =>
		question.options.some(option => answers[question.key] === option.value)
	);
}

/**
 * Mostra il quiz in una WebView e salva le risposte nel globalState
 * @param {vscode.ExtensionContext} context
 */
function runTomQuiz(context) {
	const ans = getSavedAnswers(context);

	if (isAnswersComplete(ans)) {
		vscode.window.showInformationMessage(
			"User profile already configured."
		);
		return;
	}

	const panel = vscode.window.createWebviewPanel(
		"quizWebview",
		"Theory Of Mind Profiler",
		vscode.ViewColumn.Beside,
		{ enableScripts: true }
	);

	panel.webview.html = getQuizHtml(panel.webview, context);

	panel.webview.onDidReceiveMessage(
		async (message) => {

			if (message.type === 'saveConfig') {
				const answers = message.value;

				if (!isAnswersComplete(answers)) {
					vscode.window.showErrorMessage(
						'Please answer every question before saving your profile.'
					);
					return;
				}

				const profile = Object.fromEntries(
					QUESTIONS.map(question => [question.key, answers[question.key]])
				);

				await context.globalState.update('userMind', profile);

				vscode.window.showInformationMessage(
					'Configuration saved successfully!'
				);
				panel.dispose();
			}
		},
		undefined,
		context.subscriptions
	);
}

/**
 * Converte i caratteri speciali nei corrispondenti HTML entity.
 * @param {string} value
 * @returns {string}
 */
function escapeHtml(value) {
	const entities = /** @type {Record<string, string>} */ ({
		'&': '&amp;',
		'<': '&lt;',
		'>': '&gt;',
		'"': '&quot;',
		"'": '&#39;'
	});

	return value.replace(/[&<>"']/g, character => entities[character]);
}

function getQuizHtml(webview, context) {
	const questionsJson = JSON.stringify(QUESTIONS).replace(/</g, '\\u003c');

	const stepsHtml = QUESTIONS.map((question, index) => `
        <section class="step" data-step="${index}" hidden>
            <p class="step-number">Question ${index + 1} of ${QUESTIONS.length}</p>
            <h2 id="question-${index}">${escapeHtml(question.title)}</h2>
            <p class="question-description">${escapeHtml(question.description)}</p>

            <div class="button-group" role="group" aria-labelledby="question-${index}">
                ${question.options.map(option => `
                    <button
                        class="option"
                        type="button"
                        data-value="${escapeHtml(option.value)}"
                        aria-pressed="false">
                        <strong>${escapeHtml(option.value)}</strong>
                        <span>${escapeHtml(option.description)}</span>
                    </button>
                `).join('')}
            </div>
        </section>
    `).join('');

	return `
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Theory Of Mind Profiler</title>

            <style>
                body {
                    font-family: Arial, sans-serif;
                    max-width: 760px;
                    margin: 0 auto;
                    padding: 24px;
                    background-color: #1e1e1e;
                    color: white;
                }

                h1, h2 {
                    color: #4fc3f7;
                }

                .progress-label {
                    margin-top: 24px;
                }

                .progress-track {
                    height: 8px;
                    background-color: #444;
                    border-radius: 4px;
                    overflow: hidden;
                }

                .progress-bar {
                    width: 0;
                    height: 100%;
                    background-color: #007acc;
                    transition: width 0.2s ease;
                }

                .question-description,
                .step-number {
                    color: #bbb;
                }

                .button-group {
                    display: grid;
                    gap: 10px;
                    margin-top: 20px;
                }

                button {
                    padding: 12px 16px;
                    cursor: pointer;
                    border: 1px solid #555;
                    border-radius: 6px;
                    background-color: #2d2d2d;
                    color: white;
                    text-align: left;
                }

                button:hover,
                button.selected {
                    border-color: #4fc3f7;
                    background-color: #007acc;
                }

                .option span {
                    display: block;
                    margin-top: 4px;
                    color: #ccc;
                }

                .navigation {
                    display: flex;
                    justify-content: space-between;
                    margin-top: 24px;
                }

                .navigation button {
                    background-color: #007acc;
                }

                button:disabled {
                    opacity: 0.5;
                    cursor: default;
                }

                [hidden] {
                    display: none !important;
                }
            </style>
        </head>

        <body>
            <h1>Theory Of Mind Profiler</h1>
            <p>Answer the questions to personalize your code explanations.</p>

            <p class="progress-label" id="progress-label"></p>
            <div
                class="progress-track"
                role="progressbar"
                aria-label="Questionnaire progress"
                aria-valuemin="0"
                aria-valuemax="${QUESTIONS.length}"
                aria-valuenow="1">
                <div class="progress-bar" id="progress-bar"></div>
            </div>

            <main id="steps">
                ${stepsHtml}
            </main>

			<p id="error-message" role="alert" aria-live="polite"></p>

            <nav class="navigation" aria-label="Questionnaire navigation">
                <button id="previous" type="button">Previous</button>
                <button id="next" type="button">Next</button>
                <button id="save" type="button" hidden>Save configuration</button>
            </nav>

            <script>
                const vscode = acquireVsCodeApi();
                const questions = ${questionsJson};
                const answers = {};
                const steps = Array.from(document.querySelectorAll('.step'));
                const progressBar = document.getElementById('progress-bar');
                const progressTrack = document.querySelector('.progress-track');
				const errorMessage = document.getElementById('error-message');
                let currentStep = 0;

                function showStep(index) {
                    currentStep = index;

                    steps.forEach((step, stepIndex) => {
                        step.hidden = stepIndex !== currentStep;
                    });

                    document.getElementById('progress-label').textContent =
                        'Question ' + (currentStep + 1) + ' of ' + questions.length;

                    progressBar.style.width =
                        ((currentStep + 1) / questions.length * 100) + '%';

                    progressTrack.setAttribute('aria-valuenow', String(currentStep + 1));

                    document.getElementById('previous').disabled = currentStep === 0;
                    document.getElementById('next').hidden =
                        currentStep === questions.length - 1;
                    document.getElementById('save').hidden =
                        currentStep !== questions.length - 1;

                    updateSelectedOption();
                }

                function updateSelectedOption() {
                    const question = questions[currentStep];

                    steps[currentStep].querySelectorAll('.option').forEach(button => {
                        const selected = answers[question.key] === button.dataset.value;
                        button.classList.toggle('selected', selected);
                        button.setAttribute('aria-pressed', String(selected));
                    });
                }

                document.getElementById('steps').addEventListener('click', event => {
                    const button = event.target.closest('.option');
                    if (!button) return;

                    const stepIndex = Number(button.closest('.step').dataset.step);
                    const question = questions[stepIndex];

                    answers[question.key] = button.dataset.value;

                    if (stepIndex === currentStep) {
                        updateSelectedOption();
                    }
                });

                document.getElementById('previous').addEventListener('click', () => {
                    if (currentStep > 0) {
                        showStep(currentStep - 1);
                    }
                });

                document.getElementById('next').addEventListener('click', () => {
                    const question = questions[currentStep];
					const answered = question.options.some(
						option => answers[question.key] === option.value
					);

					if (!answered) {
						errorMessage.textContent = 'Please select an answer before continuing.';
						return;
					}
					
					errorMessage.textContent = '';
					showStep(currentStep + 1);
                });

                document.getElementById('save').addEventListener('click', () => {
                    const missingIndex = questions.findIndex(question =>
						!question.options.some(option => answers[question.key] === option.value)
					);

					if (missingIndex !== -1) {
						showStep(missingIndex);
						errorMessage.textContent = 'Answer every question before saving.';
						return;
					}

					vscode.postMessage({
						type: 'saveConfig',
						value: answers
					});
				});

                showStep(0);
            </script>
        </body>
        </html>
    `;
}

/* Funzione per recuperare le risposte salvate
* @param {vscode.ExtensionContext} context
* @returns {Object} Un oggetto contenente le risposte salvate nel globalState, oppure un oggetto vuoto se non ci sono risposte salvate.
*/
function getSavedAnswers(context) {
	const answers = context.globalState.get('userMind');
	return answers && typeof answers === 'object' && !Array.isArray(answers) ? answers : {};
}


/**
 * @param {vscode.ExtensionContext} context
 */
function flushUserMind(context) {
	context.globalState.update("userMind", {});
}

/**
 * @param {vscode.ExtensionContext} context
 */
function showUserMentalState(context) {

	let userMind = context.globalState.get('userMind');

	if (!userMind || Object.keys(userMind).length === 0) {
		vscode.window.showInformationMessage("No user profile found.");
		return;
	}

	const userMindString = [
		`- Programming experience: ${userMind["What is your programming experience level?"] || "N/A"}`,
		`- Role: ${userMind["What is your current role?"] || "N/A"}`,
		`- Using extension for: ${userMind["Why are you using this extension?"] || "N/A"}`,
		`- Preferred explanation style: ${userMind["How do you prefer to receive explanations?"] || "N/A"}`,
		`- Main language: ${userMind["Which languages do you mainly use?"] || "N/A"}`,
		`- Main goal: ${userMind["What is your main goal with this extension?"] || "N/A"}`,
		`- Preferred tone: ${userMind["What tone do you prefer from the assistant?"] || "N/A"}`
	].join("\n");

	vscode.window.showInformationMessage(userMindString);
}

module.exports = {
	runTomQuiz,
	// getSavedAnswers,
	flushUserMind,
	showUserMentalState
};