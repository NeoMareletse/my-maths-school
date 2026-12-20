const article = document.querySelector('article');

function add(tag, text, parent = article) {
  const element = document.createElement(tag);
  element.textContent = text;
  parent.append(element);
  return element;
}

async function loadLesson() {
  const id = new URLSearchParams(location.search).get('id');
  try {
    const response = await fetch('data/lessons.json');
    if (!response.ok) throw new Error('Lesson request failed');
    const lessons = await response.json();
    const lesson = lessons.find(item => item.id === id);
    if (!lesson) {
      article.textContent = 'Lesson not found. Choose a lesson from the course roadmap.';
      return;
    }

    document.title = lesson.topic + ' · My Maths School';
    article.replaceChildren();
    add('small', lesson.phase + ' · ' + lesson.topic);
    add('h1', lesson.title);
    add('h2', 'Learning goals');
    const goals = add('ul', '');
    for (const goal of lesson.learningGoals) add('li', goal, goals);

    add('h2', 'Video');
    if (lesson.videoUrl) {
      add('a', 'Watch lesson').href = lesson.videoUrl;
    } else {
      add('p', 'No video yet.');
    }

    add('h2', 'Resources');
    if (lesson.resourceLinks.length) {
      const resources = add('ul', '');
      for (const link of lesson.resourceLinks) {
        add('a', link.label, add('li', '', resources)).href = link.url;
      }
    } else {
      add('p', 'No resources yet.');
    }
  } catch {
    article.textContent = 'We couldn’t load this lesson. Try refreshing the page. If you’re studying locally, start the web server described in the README.';
  }
}

loadLesson();
