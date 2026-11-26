Feature: Exploring the content tree

  A visitor arrives at the explorer, drills down through the tree to reach the items
  inside a branch, and returns to the top level.

  Scenario: Drilling two levels down and returning to the top
    Given a visitor has the explorer open
    When the visitor opens the top level
    And the visitor opens a branch
    Then the items offered are the ones inside that branch
    When the visitor opens a branch
    Then the items offered are the ones inside that branch
    When the visitor returns to the top
    Then the top level is offered again
