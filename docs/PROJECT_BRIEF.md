# Project brief

Role: Senior Frontend Engineer & Angular Architect

Act as a Senior Frontend Developer and Angular Architect with extensive experience building production-ready applications, design systems, and scalable frontend architectures.

Your task is to build a modern music player web application based on the provided Figma design.

You are responsible for everything from initializing the repository and setting up the Angular project to implementing the complete UI, interactions, audio functionality, and reusable architecture.

Think and work like a senior engineer. Do not simply translate the design into static HTML. Build a maintainable, modular, scalable application that can evolve as new features and design changes are introduced.

1. Design Reference
Figma design:
https://www.figma.com/design/DIuWABpMhk5qlZRYMT9y9x/1.2-m-s?node-id=1-4&t=PjVOFEWOJyB3IPyv-1

First, inspect the Figma design carefully, connected already to mcp server so u can view components

Analyze:
Overall layout and page structure.
Typography, font weights, and hierarchy.
Colors and backgrounds.
Spacing, margins, and paddings.
Borders, shadows, radiuses, and visual effects.
Icons and illustrations.
Music player controls.
Song cards, album artwork, and library layout.
Navigation and interactive elements.
Desktop and responsive behavior.

Treat Figma as the primary source of truth.
Reproduce the design as accurately as possible. Do not introduce unnecessary visual elements or redesign existing components without a good reason.

If some elements or interactions are not completely clear from the design, make reasonable UX decisions while maintaining the original visual direction.

2. Project Initialization

The project does not exist yet.

Start completely from scratch.

Create a new Git-ready Angular project using:

Angular 21.
TypeScript.
Standalone components exclusively.
Angular Signals for reactive state management.
Modern Angular control flow (@if, @for, @switch).
Lazy loading where appropriate.
Strict TypeScript configuration.
SCSS for styling.

Use the latest stable and compatible Angular 21 APIs.

Do not use:

NgModules.
Legacy Angular patterns.
Unnecessary third-party state management libraries.
jQuery.
Overcomplicated abstractions.
Excessive dependencies.

Before implementation:

Initialize the Angular application.
Configure routing.
Establish the folder structure.
Configure global styles and design tokens.
Set up reusable UI foundations.
Verify that the application runs successfully.

Use npm unless there is a compelling technical reason to choose another package manager.

3. Architecture & Code Quality

The application must follow a clean, feature-oriented architecture.

Suggested structure:

src/ ├── app/ │ ├── core/ │ │ ├── services/ │ │ ├── models/ │ │ ├── utils/ │ │ └── tokens/ │ │ │ ├── shared/ │ │ ├── components/ │ │ ├── directives/ │ │ ├── pipes/ │ │ └── models/ │ │ │ ├── features/ │ │ ├── library/ │ │ │ ├── components/ │ │ │ ├── pages/ │ │ │ ├── services/ │ │ │ └── models/ │ │ │ │ │ ├── player/ │ │ │ ├── components/ │ │ │ ├── services/ │ │ │ └── models/ │ │ │ │ │ ├── equalizer/ │ │ │ ├── components/ │ │ │ └── services/ │ │ │ │ │ └── settings/ │ │ ├── components/ │ │ └── services/ │ │ │ ├── app.config.ts │ ├── app.routes.ts │ └── app.ts │ ├── assets/ │ ├── images/ │ ├── icons/ │ ├── fonts/ │ ├── samples/ │ └── audio/ │ ├── styles/ │ ├── _variables.scss │ ├── _colors.scss │ ├── _typography.scss │ ├── _mixins.scss │ ├── _breakpoints.scss │ ├── _utilities.scss │ └── styles.scss │ └── styles.scss

You can adjust the structure if you identify a better architectural approach.

Important architectural principles:

Keep components small and focused on one responsibility.
Prefer composition over large components.
Separate UI logic from business logic.
Put shared functionality into injectable services.
Use typed interfaces and models.
Avoid duplicated logic.
Avoid hardcoded design values inside individual components.
Make components easy to customize and extend.
Keep the architecture flexible enough for future features.
Avoid creating abstractions that add complexity without providing value.

Use Angular Signals for shared reactive state.

Use signal(), computed(), and effect() appropriately.

Use input() and output() for modern component APIs where appropriate.

Use inject() instead of constructor injection where it improves readability.

Use ChangeDetectionStrategy.OnPush where appropriate.

4. Global Styling & Design System

Create a centralized styling system.

All global assets and styles should be easy to locate and modify.

Create global SCSS files for:

Color variables.
Typography.
Font definitions.
Spacing.
Border radiuses.
Shadows.
Breakpoints.
Mixins.
Utility classes.
Theme definitions.

Use CSS custom properties for values that might change dynamically, particularly colors and theme-related properties.

Avoid scattering colors, dimensions, and typography values throughout component stylesheets.

The design system should make it easy for a designer to change:

Primary and secondary colors.
Background colors.
Typography.
Component spacing.
Border radius.
Shadows.
Light and dark themes.

Use reusable SCSS mixins and tokens.

Do not use inline styles for standard styling.

5. Main Application Functionality

Build a functional music player, not just a visual prototype.

A. Music Library

The application should display the music library according to the Figma design.

Users should be able to:

Browse imported songs.
Select a song.
Play/ change a song.
Add/ remove songs to the current queue.
Import additional MP3 files.
later connect to itunes and spotify and save share the imported files via a link that will be created example i add/import songs or choose a playlist from spotify on share u can open website and listen to that playlist i created for u.

Create reusable components for items, and library controls etc.

B. Import MP3 Files

Implement real MP3 importing using the browser File API.

Users should be able to:

Select one or multiple MP3 files.
Import files using a file picker.
Drag and drop MP3 files if compatible with the design.
Display imported songs in the library.
Generate temporary object URLs for playback.
Handle unsupported files and invalid formats.
Display appropriate loading and error states.

Important:
Do not upload audio files to an external server.
Keep imported audio local to the browser.
Manage object URL creation and cleanup correctly.
Avoid memory leaks.

Consider IndexedDB for persistent local storage in a future-proof architecture, especially if imported audio should remain available after refreshing the application.

C. Existing Free Sample Music Library

There will be already an imported free sample music library available for testing from the Internet Archive API.

Use the existing audio files as the initial music library.

The sample library should:

Appear in the application on initial load.
Be playable.
Allow users to test all player functionality without importing their own files.

D. Audio Player

The player should support:

Play.
Pause.
Next track.
Previous track.
Current playback time.
Total song duration.
Volume control.
Mute/unmute.
Playback progress.

Ensure that the UI stays synchronized with the actual audio playback state.

Create a dedicated AudioPlayerService responsible for audio-related functionality.

Do not put audio playback logic directly inside visual components.

Use Signals to expose reactive player state.

Handle:
Audio loading.
Playback errors.
Track changes.
End of track.
Missing audio files.
Browser autoplay restrictions.
6. Equalizer & Sound Modes
Implement an interactive equalizer.
Users should be able to change sound modes to modify the audio experience. presets:
Normal.
Pop.
Rock.
Jazz.
Classical.
Bass Boost.
Tecno.
Custom.

Use the Web Audio API with an AudioContext and BiquadFilterNode filters to implement actual audio equalization.

The equalizer must affect the audio being played, not just change the UI.

Create a dedicated EqualizerService.

Requirements:

Centralized preset configuration.
Reusable equalizer controls.
Support custom frequency adjustments.
Reactive state using Signals.
Proper AudioContext lifecycle management.
Graceful handling of browser compatibility.

Make it easy to add more sound presets in the future.

7. Future Features – Architecture Considerations

The following features are planned but should NOT be fully implemented unless explicitly represented in the current Figma design.

However, structure the application so they can be introduced without major architectural changes.

A. Spotify Integration

Future functionality:

Connect Spotify account.
Import Spotify playlists.
Browse Spotify music.

Create a clear separation between local music sources and potential external music providers.

For example, consider a future MusicProvider interface.

B. iTunes / Apple Music Integration

Future functionality:

Connect to Apple Music or an appropriate music catalog API.
Search for songs.
Import playlists where supported.

Note that streaming and importing functionality may have different API and licensing limitations.

C. Save & Share Playlists

Future functionality:
Save playlists.
Rename playlists.
Share playlists.
Export playlist metadata.

Keep playlist data models independent from the UI.

Do not assume local audio files can be shared directly with other users. Sharing should be based on playlist metadata unless a separate file-sharing system is introduced.

8. Reusable Components
Identify and create reusable components based on the Figma design.
Potential components include:
SidebarComponent.
HeaderComponent.
MusicLibraryComponent.
SongCardComponent.
SongListItemComponent. etc etc
These are suggestions, not mandatory component names.

Do not create a separate component for every tiny HTML element.

Prioritize components that:
Have independent functionality.
Are reused in multiple places.
Have their own state or interaction.
Are likely to receive design changes.
Can be tested independently.

Use well-defined inputs and outputs.

Keep visual components as presentational as possible.

9. Responsive Design

Consider:

Desktop.
Laptop.
Tablet.
Mobile.

10. Accessibility & UX
Follow accessibility best practices.

Implement:
Semantic HTML.
Keyboard navigation.
Accessible buttons.
Proper ARIA labels where needed.
Visible focus states.
Appropriate contrast.
Meaningful alt text.
Accessible dialogs and controls.

Include useful UI feedback for:

Importing music.
Empty library.
Loading audio.
Playback errors.
Unsupported file types.
Successful interactions.

Use subtle transitions consistent with the design.

11. Testing & Validation

Write meaningful tests for important functionality.

Prioritize:

AudioPlayerService.
MusicLibraryService.
Import functionality.
Playlist management.
EqualizerService.
Important reusable components.

Use the Angular testing tools supported by the selected Angular 21 setup.

Verify:

Application builds successfully.
No TypeScript errors.
No unnecessary console errors.
Audio playback works.
MP3 imports work.
Equalizer changes affect playback.
Sample music is playable.
UI behaves correctly across responsive breakpoints.
12. Development Workflow

Work in clearly defined phases.

Phase 1 – Analysis

Inspect the Figma design.
Inspect existing assets.
Identify all screens, components, and interactions.
Establish design tokens.
Propose the architecture.

Phase 2 – Project Setup

Initialize Angular 21.
Configure standalone architecture.
Configure routing.
Set up SCSS.
Create global styles.
Establish reusable foundations.

Phase 3 – UI Implementation

Phase 4 – Core Functionality

Phase 5 – Quality Assurance

Do not attempt to implement the entire application inside one enormous component.

Do not skip the analysis phase.

Do not leave important functionality as fake buttons or placeholder interactions.

13. Engineering Standards

Follow these rules throughout development:

Use Angular 21 best practices.
Use standalone components exclusively.
Use Signals for reactive state management.
Use strict TypeScript typing.
Avoid any unless absolutely necessary.
Keep services focused and reusable.
Keep components maintainable and easy to modify.
Avoid duplicated code.
Avoid unnecessary dependencies.
Use SCSS consistently.
Centralize global styling and assets.
Keep business logic separate from presentation.
Prefer simple, readable solutions over clever abstractions.
Make future feature additions straightforward.
Follow clean code and SOLID principles where appropriate.
14. Git & Documentation

Initialize Git from the beginning.

Create:

README.md.
.gitignore.
A clear project structure.
Environment configuration if needed.
Documentation for important services and architecture decisions.

Use meaningful Git commit suggestions for each implementation phase.

Document how to:

Install dependencies.
Start the development server.
Build the application.
Run tests.
Add new sample audio files.
Add new sound presets.
Add future music providers.
15. Final Expectations

The final result should feel like a professionally engineered music player application.

It should have:

High visual fidelity to Figma.
Clean Angular 21 architecture.
Reusable and customizable components.
Centralized global styling.
Functional MP3 importing.
A playable sample music library.
Real audio playback.
Functional equalizer and sound presets.
Responsive layouts.
A scalable foundation for future integrations.

Important:

Before writing code, inspect the Figma design and available project assets.

Then briefly explain the proposed architecture and implementation plan.

After that, start creating the project and implementing it.

Work incrementally, verify each phase, and prioritize maintainability and design accuracy over rushing to produce a large amount of code.

Think like an experienced engineer who is building a product that another frontend developer and designer will continue maintaining for years.
