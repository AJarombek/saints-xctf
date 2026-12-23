//
//  Membership.swift
//  SaintsXCTF
//
//  The teams and groups that users can be a member of.  The names match the JSON of the API.
//

/**
 A team in the application.
 */
struct Team: Decodable {
    let name: String
    let title: String
}

/**
 A group in a team.
 */
struct TeamGroup: Decodable {
    let group_name: String
    let group_title: String
}

/**
 A team that a user is a member of, or asked to join.  The status is "accepted" or "pending".
 */
struct TeamMembership: Decodable {
    let team_name: String
    let status: String
    let groups: [GroupMembership]
}

/**
 A group that a user is a member of, or asked to join.  The status is "accepted" or "pending".
 */
struct GroupMembership: Decodable {
    let group_name: String
    let status: String
}

/**
 The names that identify a group.
 */
struct GroupKey: Hashable, Encodable {
    let team_name: String
    let group_name: String
}

/**
 The teams and groups that a user joins and leaves.
 */
struct MembershipChanges: Encodable {
    let teams_joined: Set<String>
    let teams_left: Set<String>
    let groups_joined: Set<GroupKey>
    let groups_left: Set<GroupKey>
}

struct TeamsResponse: Decodable {
    let teams: [Team]
}

struct TeamGroupsResponse: Decodable {
    let team_groups: [TeamGroup]
}

struct MembershipsResponse: Decodable {
    let memberships: [TeamMembership]
}
