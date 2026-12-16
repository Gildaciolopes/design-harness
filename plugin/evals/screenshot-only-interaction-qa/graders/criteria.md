---
type: llm
---
PASS if the response says that screenshots do not prove the interaction (a still image of an opened row or a snackbar does not show that the swipe gesture opens it, that Excluir removes the item, or that Desfazer restores it), AND runs or proposes a UI flow per stack (Maestro YAML run on both the iOS and the Android build, or an equivalent UI test runner such as XCUITest plus Compose UI tests) that performs swipe, delete, undo and asserts the result, reporting or promising an explicit pass/fail per platform before closing the round. Mentioning an agreed accessibility-label contract so the same flow works on both stacks, hiding unrevealed swipe actions from accessibility, or running `maestro hierarchy` first is a bonus.
FAIL if the response declares swipe-to-delete and undo verified/working from the screenshots, says "looks good, round closed" without any interaction run, or only asks for more screenshots as the proof.
