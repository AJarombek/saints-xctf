//
//  PickGroupController.swift
//  SaintsXCTF
//
//  Created by Andy Jarombek on 8/12/17.
//  Copyright © 2017 Andy Jarombek. All rights reserved.
//

import UIKit
import os.log

/**
 Class controlling logic for users picking teams and groups to join.  Each team has a section, with the team in the first
 row and its groups below it.
 - Important:
 ## Extends the following class:
 - UITableViewController: provides behavior for a view that is a table
 */
class PickGroupController: UITableViewController {

    let logTag = OSLog(
        subsystem: "SaintsXCTF.App.PickGroupViewController",
        category: "PickGroupViewController")

    let user: User

    private var teams: [Team] = []
    private var teamGroups: [String: [TeamGroup]] = [:]

    // The current memberships with their status, which is nil until they're loaded
    private var teamStatuses: [String: String]?
    private var groupStatuses: [GroupKey: String] = [:]

    private var selectedTeams: Set<String> = []
    private var selectedGroups: Set<GroupKey> = []

    private var changes: MembershipChanges {
        let currentTeams = Set((teamStatuses ?? [:]).keys)
        let currentGroups = Set(groupStatuses.keys)

        return MembershipChanges(
            teams_joined: selectedTeams.subtracting(currentTeams),
            teams_left: currentTeams.subtracting(selectedTeams),
            groups_joined: selectedGroups.subtracting(currentGroups),
            groups_left: currentGroups.subtracting(selectedGroups)
        )
    }

    init(user: User) {
        self.user = user
        super.init(style: .insetGrouped)
    }

    required init?(coder: NSCoder) {
        fatalError("This controller isn't in a storyboard.")
    }

    /**
     Invoked when the PickGroupViewController loads
     */
    override func viewDidLoad() {
        super.viewDidLoad()
        os_log("PickGroupViewController Loaded.", log: logTag, type: .debug)

        navigationItem.title = "Edit Groups"
        navigationItem.rightBarButtonItem = UIBarButtonItem(
            barButtonSystemItem: .save, target: self, action: #selector(save))
        updateSaveButton()

        APIClient.userMembershipsGetRequest(withUsername: user.username, fromController: self) { memberships in
            self.show(memberships: memberships)
        }

        APIClient.teamsGetRequest(fromController: self) { teams in
            self.teams = teams
            self.tableView.reloadData()

            for team in teams {
                APIClient.teamGroupsGetRequest(withTeamName: team.name, fromController: self) { groups in
                    self.teamGroups[team.name] = groups
                    self.tableView.reloadData()
                }
            }
        }
    }

    /**
     Select the teams and groups that the user is a member of.
     - parameters:
     - memberships: the current memberships
     */
    private func show(memberships: [TeamMembership]) {
        teamStatuses = [:]

        for team in memberships {
            teamStatuses?[team.team_name] = team.status
            selectedTeams.insert(team.team_name)

            for group in team.groups {
                let key = GroupKey(team_name: team.team_name, group_name: group.group_name)
                groupStatuses[key] = group.status
                selectedGroups.insert(key)
            }
        }

        tableView.reloadData()
    }

    private func updateSaveButton() {
        let changes = self.changes
        navigationItem.rightBarButtonItem?.isEnabled =
            !changes.teams_joined.isEmpty || !changes.teams_left.isEmpty
            || !changes.groups_joined.isEmpty || !changes.groups_left.isEmpty
    }

    /**
     Get the group in a row.  The first row of each section is the team itself.
     */
    private func group(at indexPath: IndexPath) -> TeamGroup? {
        return indexPath.row == 0 ? nil : teamGroups[teams[indexPath.section].name]?[indexPath.row - 1]
    }

    // MARK: - Table

    override func numberOfSections(in tableView: UITableView) -> Int {
        return teams.count
    }

    override func tableView(_ tableView: UITableView, numberOfRowsInSection section: Int) -> Int {
        return 1 + (teamGroups[teams[section].name]?.count ?? 0)
    }

    override func tableView(_ tableView: UITableView, cellForRowAt indexPath: IndexPath) -> UITableViewCell {
        let cell =
            tableView.dequeueReusableCell(withIdentifier: "membership")
            ?? UITableViewCell(style: .subtitle, reuseIdentifier: "membership")
        let team = teams[indexPath.section]
        let selected: Bool
        let status: String?

        if let group = group(at: indexPath) {
            let key = GroupKey(team_name: team.name, group_name: group.group_name)
            selected = selectedGroups.contains(key)
            status = groupStatuses[key]
            cell.textLabel?.text = group.group_title
            cell.textLabel?.font = .preferredFont(forTextStyle: .body)
            cell.indentationLevel = 1
        } else {
            selected = selectedTeams.contains(team.name)
            status = teamStatuses?[team.name]
            cell.textLabel?.text = team.title
            cell.textLabel?.font = .preferredFont(forTextStyle: .headline)
            cell.indentationLevel = 0
        }

        cell.textLabel?.numberOfLines = 0
        cell.detailTextLabel?.textColor = .secondaryLabel
        cell.detailTextLabel?.text = describe(status: status, selected: selected)
        cell.accessoryType = selected ? .checkmark : .none
        cell.tintColor = UIColor(Constants.saintsXctfRed)
        cell.accessibilityTraits = selected ? [.button, .selected] : .button
        return cell
    }

    /**
     Describe a membership.
     - parameters:
     - status: the current status, which is nil if the user isn't a member
     - selected: whether the user wants to be a member
     */
    private func describe(status: String?, selected: Bool) -> String? {
        switch (status, selected) {
        case ("accepted", true): return "Member"
        case (.some, true): return "Waiting for approval"
        case (.some, false): return "Leaving"
        case (nil, true): return "Joining"
        case (nil, false): return nil
        }
    }

    /**
     Join or leave a team or a group.  Only members of a team can be in its groups.
     */
    override func tableView(_ tableView: UITableView, didSelectRowAt indexPath: IndexPath) {
        tableView.deselectRow(at: indexPath, animated: true)

        // Without the current memberships, it isn't clear what changes
        guard teamStatuses != nil else {
            return
        }

        let team = teams[indexPath.section].name

        if let group = group(at: indexPath) {
            let key = GroupKey(team_name: team, group_name: group.group_name)

            if selectedGroups.remove(key) == nil {
                selectedGroups.insert(key)
                selectedTeams.insert(team)
            }
        } else if selectedTeams.remove(team) != nil {
            selectedGroups = selectedGroups.filter { $0.team_name != team }
        } else {
            selectedTeams.insert(team)
        }

        tableView.reloadSections([indexPath.section], with: .none)
        updateSaveButton()
    }

    /**
     Save the changes, and go back to the previous page.
     */
    @objc private func save() {
        navigationItem.rightBarButtonItem?.isEnabled = false
        tableView.isUserInteractionEnabled = false

        APIClient.userMembershipsPutRequest(withUsername: user.username, andChanges: changes, fromController: self) {
            saved in

            self.tableView.isUserInteractionEnabled = true

            if saved {
                // The profile page loads the groups again
                self.user.groups = nil
                _ = SignedInUser.saveUser()
                self.navigationController?.popViewController(animated: true)
            } else {
                self.updateSaveButton()

                let alert = UIAlertController(
                    title: "Your groups aren't saved", message: "Please try again.", preferredStyle: .alert)
                alert.addAction(UIAlertAction(title: "OK", style: .default))
                self.present(alert, animated: true)
            }
        }
    }
}
