export function Toast({ message }) {
  return (
    <div id="toast" class="toast" role="status" aria-atomic="true" hidden={!message}>
      {message}
    </div>
  );
}

