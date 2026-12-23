//
//  GroupPicker.swift
//  SaintsXCTF
//
//  Created by Andrew Jarombek on 12/23/26.
//  Copyright © 2026 Andy Jarombek. All rights reserved.
//

import SwiftUI

/**
 The teams and groups that the signed in user is in, and the changes that they make.
 */
class GroupPicker: ObservableObject {
    @Published private(set) var teams: [Team] = []
    @Published private(set) var teamGroups: [String: [TeamGroup]] = [:]

    // There are no statuses until the memberships are loaded
    @Published private var teamStatuses: [String: String]?
    @Published private var groupStatuses: [GroupKey: String] = [:]
    @Published private var selectedTeams: Set<String> = []
    @Published private var selectedGroups: Set<GroupKey> = []

    var changes: MembershipChanges {
        let currentTeams = Set((teamStatuses ?? [:]).keys)
        let currentGroups = Set(groupStatuses.keys)

        return MembershipChanges(
            teams_joined: selectedTeams.subtracting(currentTeams),
            teams_left: currentTeams.subtracting(selectedTeams),
            groups_joined: selectedGroups.subtracting(currentGroups),
            groups_left: currentGroups.subtracting(selectedGroups)
        )
    }

    var hasChanges: Bool {
        return selectedTeams != Set((teamStatuses ?? [:]).keys) || selectedGroups != Set(groupStatuses.keys)
    }

    func load() {
        guard teams.isEmpty else {
            return
        }

        APIClient.userMembershipsGetRequest(withUsername: SignedInUser.user.username, fromController: nil) {
            self.show(memberships: $0)
        }

        APIClient.teamsGetRequest(fromController: nil) { teams in
            self.teams = teams

            for team in teams {
                APIClient.teamGroupsGetRequest(withTeamName: team.name, fromController: nil) {
                    self.teamGroups[team.name] = $0
                }
            }
        }
    }

    func show(memberships: [TeamMembership]) {
        teamStatuses = Dictionary(uniqueKeysWithValues: memberships.map { ($0.team_name, $0.status) })
        selectedTeams = Set(memberships.map { $0.team_name })

        for team in memberships {
            for group in team.groups {
                let key = GroupKey(team_name: team.team_name, group_name: group.group_name)
                groupStatuses[key] = group.status
                selectedGroups.insert(key)
            }
        }
    }

    func isSelected(team: String) -> Bool {
        return selectedTeams.contains(team)
    }

    func isSelected(group: GroupKey) -> Bool {
        return selectedGroups.contains(group)
    }

    func status(team: String) -> String? {
        return describe(status: teamStatuses?[team], selected: isSelected(team: team))
    }

    func status(group: GroupKey) -> String? {
        return describe(status: groupStatuses[group], selected: isSelected(group: group))
    }

    /**
     Join or leave a team.  Leaving a team also leaves its groups.
     */
    func toggle(team: String) {
        guard teamStatuses != nil else {
            return
        }

        if selectedTeams.remove(team) != nil {
            selectedGroups = selectedGroups.filter { $0.team_name != team }
        } else {
            selectedTeams.insert(team)
        }
    }

    /**
     Join or leave a group.  Joining a group also joins its team.
     */
    func toggle(group: GroupKey) {
        guard teamStatuses != nil else {
            return
        }

        if selectedGroups.remove(group) == nil {
            selectedGroups.insert(group)
            selectedTeams.insert(group.team_name)
        }
    }

    private func describe(status: String?, selected: Bool) -> String? {
        switch (status, selected) {
        case ("accepted", true): return "Member"
        case (.some, true): return "Waiting for approval"
        case (.some, false): return "Leaving"
        case (nil, true): return "Joining"
        case (nil, false): return nil
        }
    }
}
