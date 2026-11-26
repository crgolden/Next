Feature: Telling a visitor when the tree cannot be shown

  When the content behind the explorer is missing, empty or not a tree, the visitor is told so
  plainly instead of being shown a blank page.

  Scenario: The content cannot be fetched
    Given the content is unavailable
    When the visitor opens the explorer
    Then the visitor is told the content could not be fetched

  Scenario: The content holds no rows
    Given the content has no rows
    When the visitor opens the explorer
    Then the visitor is told there is no content yet

  Scenario: The content does not form a tree
    Given the content lists the same item twice
    When the visitor opens the explorer
    Then the visitor is told the content is not a tree
