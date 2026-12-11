"use client";

export default function IllustrationError() {
  return (
    <main className="education-app">
      <section className="intro" role="alert">
        <h1>The illustration stopped</h1>
        <p className="intro-description">
          Reload the workspace to continue with the default illustration.
        </p>
        <button
          type="button"
          className="primary-button"
          onClick={() => window.location.reload()}
        >
          Reload illustration
        </button>
      </section>
    </main>
  );
}
