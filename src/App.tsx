import { useEffect, useState, type FormEvent } from "react";
import { downloadTasks } from "./taskExport";
import { STORAGE_KEY, loadTasks, saveTasks } from "./taskStorage";
import { createTask, formatDueDate, type Task } from "./tasks";

export function App() {
  const [tasks, setTasks] = useState<Task[]>(() => loadTasks());
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [tags, setTags] = useState("");

  // Takes up the tasks another tab saves, so a task added here is saved with
  // them rather than over them. A null key means that tab cleared all storage.
  useEffect(() => {
    function reloadTasks(event: StorageEvent) {
      if (event.key === STORAGE_KEY || event.key === null) setTasks(loadTasks());
    }
    window.addEventListener("storage", reloadTasks);
    return () => window.removeEventListener("storage", reloadTasks);
  }, []);

  function addTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const task = createTask(title, dueDate, tags);
    if (task === null) return;

    const next = [...tasks, task];
    setTasks(next);
    saveTasks(next);
    setTitle("");
    setDueDate("");
    setTags("");
  }

  return (
    <main>
      <h1>Ta-Da tasks</h1>

      <form aria-label="Add a task" onSubmit={addTask}>
        <label>
          Title
          <input value={title} onChange={(event) => setTitle(event.target.value)} required />
        </label>
        <label>
          Due date (optional)
          <input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} />
        </label>
        <label>
          Tags (optional, separated by commas)
          <input value={tags} onChange={(event) => setTags(event.target.value)} />
        </label>
        <button type="submit">Add task</button>
      </form>

      <h2>Tasks</h2>
      <button type="button" onClick={() => downloadTasks(tasks)}>
        Export tasks
      </button>
      {tasks.length === 0 ? (
        <p>No tasks yet</p>
      ) : (
        <ul aria-label="Tasks">
          {tasks.map((task, index) => (
            <li key={index}>
              <span>{task.title}</span>
              {task.dueDate !== undefined && (
                <span>
                  {" "}
                  Due <time dateTime={task.dueDate}>{formatDueDate(task.dueDate)}</time>
                </span>
              )}
              {task.tags.length > 0 && (
                <ul aria-label="Tags">
                  {task.tags.map((tag, tagIndex) => (
                    <li key={tagIndex}>{tag}</li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
