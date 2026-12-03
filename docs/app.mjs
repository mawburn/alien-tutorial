import { lessons } from './lessons.mjs'
import { readGenome } from './model.mjs'
import { evolutionExercise, feedingExercise, observationExercise } from './ecology.mjs'
import { behaviorExercise, neuronExercise } from './neural.mjs'
import { shapeExercise, cellExercise, constructionExercise, signalExercise, libraryExercise, buildExercise, libraryFiles } from './exercises.mjs'

const $ = selector => document.querySelector(selector)
const interactive = {
  feeding: feedingExercise, construction: constructionExercise, evolution: evolutionExercise,
  observe: observationExercise, cells: cellExercise, signals: signalExercise,
  neurons: neuronExercise, behavior: behaviorExercise, build: buildExercise,
}
let close = () => {}
let current = -1
let request = 0

const getJson = async name => {
  const response = await fetch(new URL('./data/' + name, import.meta.url))
  if (!response.ok) throw new Error('Could not load ' + name)
  return response.json()
}

function navigation(index) {
  $('#lessons').innerHTML = lessons.map(([id, label], i) =>
    '<a class="lesson-link" href="#' + id + '"' + (i === index ? ' aria-current="page"' : '') + '>' + label + '</a>').join('')
  for (const [selector, offset] of [['#previous', -1], ['#next', 1]]) {
    const link = $(selector)
    const topic = lessons[index + offset]
    link.hidden = !topic
    if (topic) {
      link.href = '#' + topic[0]
      link.textContent = (offset < 0 ? 'Previous · ' : 'Next · ') + topic[1]
    }
  }
}

async function openTopic(focus = false) {
  if (location.hash === '#content' && current >= 0) return
  const index = Math.max(0, lessons.findIndex(([id]) => location.hash === '#' + id))
  if (index === current) return
  current = index
  const visit = ++request
  close()
  close = () => {}
  const [id, label, title, intro, notes] = lessons[index]
  document.title = label + ' · ALIEN Guide'
  $('#title').textContent = title
  $('#intro').textContent = intro
  $('#notes').innerHTML = notes.map(([heading, body]) => '<article class="note"><h2>' + heading + '</h2><p>' + body + '</p></article>').join('')
  navigation(index)
  if (focus) {
    window.scrollTo(0, 0)
    $('#content').focus({ preventScroll: true })
  }
  const exercise = $('#exercise')
  exercise.innerHTML = '<p class="support" role="status">Loading…</p>'
  try {
    if (id === 'shapes' || id === 'library') {
      const [shapes, examples] = await Promise.all([
        getJson('shapes.json'),
        id === 'library' ? Promise.all(libraryFiles.map(getJson)).then(files => files.map(readGenome)) : [],
      ])
      if (request !== visit) return
      close = id === 'shapes' ? shapeExercise(exercise, shapes) : libraryExercise(exercise, shapes, examples)
    } else {
      close = interactive[id](exercise)
    }
  } catch (error) {
    if (request !== visit) return
    exercise.innerHTML = '<p role="alert">This demonstration could not load. Reload the page to try again.</p>'
    console.error(error)
  }
}

window.addEventListener('hashchange', () => { void openTopic(true) })
void openTopic()
