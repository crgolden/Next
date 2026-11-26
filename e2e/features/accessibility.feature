Feature: Keeping keyboard and screen reader users oriented

  A visitor who moves through the tree with a keyboard or a screen reader keeps their place:
  opening an item puts focus on its title, going back puts focus on the item they came from, and
  an end item offers nothing further to open.

  Scenario: Opening an item puts focus on its title
    Given a visitor has the explorer open
    And the visitor has opened an item below the top level
    Then focus is on the opened item's title

  Scenario: Going back returns focus to the item the visitor came from
    Given a visitor has the explorer open
    And the visitor has opened an item below the top level
    When the visitor goes back
    Then focus is on the item the visitor came from

  Scenario: Escape returns focus to the item the visitor came from
    Given a visitor has the explorer open
    And the visitor has opened an item below the top level
    When the visitor presses Escape
    Then focus is on the item the visitor came from

  Scenario: The closed explorer invites the visitor to open it
    Given a visitor has the explorer open
    Then the top level pulses to invite a click

  Scenario: Every item that can be opened invites a click
    Given a visitor has the explorer open
    And the visitor has opened the top level
    Then every item that can be opened pulses

  Scenario: An open top level offers a way back
    Given a visitor has the explorer open
    And the visitor has opened the top level
    When the visitor closes the top level
    Then focus is on the top level

  Scenario: A visitor who prefers reduced motion sees no pulse
    Given the visitor prefers reduced motion
    And a visitor has the explorer open
    Then the top level holds still

  Scenario: The closed explorer meets WCAG 2.2 AA
    Given a visitor has the explorer open
    Then the page has no accessibility violations

  Scenario: An opened level meets WCAG 2.2 AA
    Given a visitor has the explorer open
    And the visitor has opened an item below the top level
    Then the page has no accessibility violations

  Scenario: An open end item meets WCAG 2.2 AA
    Given a visitor has the explorer open
    And the visitor has opened an end item
    Then the page has no accessibility violations

  Scenario: The unavailable-content message meets WCAG 2.2 AA
    Given the content is unavailable
    When the visitor opens the explorer
    Then the page has no accessibility violations

  Scenario: An end item offers nothing further to open
    Given a visitor has the explorer open
    And the visitor has opened an end item
    Then the visitor is offered nothing further to open
