//
//  StringExt.swift
//  SaintsXCTF
//
//  Created by Andy Jarombek on 9/23/17.
//  Copyright © 2017 Andy Jarombek. All rights reserved.
//

import Foundation

/**
 Extend the functionality of the String struct
 */
extension String {

    /**
     Limit a string to a certain number of characters
     - parameters:
     - n: The max length allowed for the string
     - returns: The string with any characters beyond the allowed length removed
     */
    func safelyLimitedTo(length n: Int) -> String {
        if (self.count <= n) { return self }
        return String(Array(self).prefix(upTo: n))
    }
}
