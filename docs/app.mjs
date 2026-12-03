import { lessons } from './lessons.mjs'
import { readGenome } from './model.mjs'
import { evolutionExercise, feedingExercise, observationExercise } from './ecology.mjs'
import { shapeExercise, cellExercise, constructionExercise, signalExercise, libraryExercise, buildExercise, libraryFiles } from './exercises.mjs'

const $ = selector => document.querySelector(selector)
const key = 'alien-genome-lab-v1'
let storage
try { storage = JSON.parse(localStorage.getItem(key)) } catch {}
const completed = new Set(Array.isArray(storage?.completed) ? storage.completed.filter(id => lessons.some(row => row[0] === id)) : [])
let checks = Array.isArray(storage?.checks) ? [...new Set(storage.checks.filter(i => Number.isInteger(i) && i >= 0 && i < 6))] : []
let close = () => {}
let current = -1

function save() {
  try { localStorage.setItem(key, JSON.stringify({ completed: [...completed], checks })) } catch {}
}

const getJson = async name => {
  const response = await fetch(new URL('./data/' + name, import.meta.url))
  if (!response.ok) throw new Error('Could not load ' + name)
  return response.json()
}

function navigation() {
  $('#lessons').innerHTML = lessons.map(([id, label], index) =>
    '<a class="lesson-link" href="#' + id + '"' + (index === current ? ' aria-current="page"' : '') + '><span>' +
    String(index + 1).padStart(2, '0') + '</span>' + label +
    (completed.has(id) ? '<span class="done" aria-label="Complete">✓</span>' : '') + '</a>').join('')
  $('#progress').max = lessons.length
  $('#progress').value = completed.size
  $('#progress').setAttribute('aria-label', 'Lessons complete')
  $('#progress-count').textContent = completed.size + ' / ' + lessons.length
  const button = $('#complete')
  const marked = completed.has(lessons[current]?.[0])
  button.textContent = marked ? 'Completed' : 'Mark complete'
  button.setAttribute('aria-pressed', String(marked))
}

async function openLesson(focus = false) {
  if (location.hash === '#content' && current >= 0) return
  const index = Math.max(0, lessons.findIndex(([id]) => location.hash === '#' + id))
  if (index === current) return
  current = index
  close()
  close = () => {}
  const [id, label, title, intro, notes] = lessons[index]
  document.title = label + ' · ALIEN Genome Lab'
  $('#lesson-tag').textContent = 'Lesson ' + String(index + 1).padStart(2, '0') + ' / ' + String(lessons.length).padStart(2, '0')
  $('#title').innerHTML = title
  $('#intro').textContent = intro
  $('#notes').innerHTML = notes.map(([heading, body]) => '<article class="note"><h2>' + heading + '</h2><p>' + body + '</p></article>').join('')
  $('#next').href = '#' + (lessons[index + 1]?.[0] ?? lessons[0][0])
  $('#next').textContent = lessons[index + 1] ? 'Next · ' + lessons[index + 1][1] : 'Back to feeding'
  navigation()
  if (focus) {
    window.scrollTo(0, 0)
    $('#content').focus({ preventScroll: true })
  }
  const exercise = $('#exercise')
  exercise.innerHTML = '<p class="support" role="status">Loading the genome examples…</p>'
  try {
    if (id === 'shapes' || id === 'library') {
      const [shapes, examples] = await Promise.all([
        getJson('shapes.json'),
        id === 'library' ? Promise.all(libraryFiles.map(getJson)).then(files => files.map(readGenome)) : [],
      ])
      if (current !== index) return
      close = id === 'shapes' ? shapeExercise(exercise, shapes) : libraryExercise(exercise, shapes, examples)
    } else if (id === 'build') {
      close = buildExercise(exercise, () => checks, updated => { checks = updated; save() })
    } else {
      close = { feeding: feedingExercise, cells: cellExercise, construction: constructionExercise, signals: signalExercise, evolution: evolutionExercise, observe: observationExercise }[id](exercise)
    }
  } catch (error) {
    if (current !== index) return
    exercise.innerHTML = '<p role="alert">The lesson data could not load. Reload the page to try again.</p>'
    console.error(error)
  }
}

$('#complete').onclick = () => {
  const id = lessons[current][0]
  if (completed.has(id)) completed.delete(id)
  else completed.add(id)
  save()
  navigation()
}
window.addEventListener('hashchange', () => { void openLesson(true) })
void openLesson()
