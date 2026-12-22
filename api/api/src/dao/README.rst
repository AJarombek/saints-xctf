Overview
--------

Models for tables in the MySQL database.  Models are created with the ``SQLAlchemy`` module.

Files
-----

+---------------------------+----------------------------------------------------------------------------------------------+
| Filename                  | Description                                                                                  |
+===========================+==============================================================================================+
| ``activationCodeDao.py``  | Data Access for the ``ActivationCode`` model and ``activationcode`` MySQL table.             |
+---------------------------+----------------------------------------------------------------------------------------------+
| ``basicDao.py``           | Reusable functions used throughout the DAO classes.                                          |
+---------------------------+----------------------------------------------------------------------------------------------+
| ``commentDao.py``         | Data Access for the ``Comment`` model and ``comments`` MySQL table.                          |
+---------------------------+----------------------------------------------------------------------------------------------+
| ``flairDao.py``           | Data Access for the ``Flair`` model and ``flair`` MySQL table.                               |
+---------------------------+----------------------------------------------------------------------------------------------+
| ``forgotPasswordDao.py``  | Data Access for the ``ForgotPassword`` model and ``forgotpassword`` MySQL table.             |
+---------------------------+----------------------------------------------------------------------------------------------+
| ``groupDao.py``           | Data Access for the ``Group`` model and ``groups`` MySQL table.                              |
+---------------------------+----------------------------------------------------------------------------------------------+
| ``groupMemberDao.py``     | Data Access for the ``GroupMember`` model and ``groupmembers`` MySQL table.                  |
+---------------------------+----------------------------------------------------------------------------------------------+
| ``logDao.py``             | Data Access for the ``Log`` model and ``logs`` MySQL table.                                  |
+---------------------------+----------------------------------------------------------------------------------------------+
| ``notificationDao.py``    | Data Access for the ``Notification`` model and ``notifications`` MySQL table.                |
+---------------------------+----------------------------------------------------------------------------------------------+
| ``registrationDao.py``    | Adds new users with their first memberships and uses up their activation code.               |
+---------------------------+----------------------------------------------------------------------------------------------+
| ``teamDao.py``            | Data Access for the ``Team`` model and ``teams`` MySQL table.                                |
+---------------------------+----------------------------------------------------------------------------------------------+
| ``teamGroupDao.py``      | Data Access for the ``TeamGroup`` model and ``teamgroups`` MySQL table.                       |
+---------------------------+----------------------------------------------------------------------------------------------+
| ``teamMemberDao.py``      | Data Access for the ``TeamMember`` model and ``teammembers`` MySQL table.                    |
+---------------------------+----------------------------------------------------------------------------------------------+
| ``typeDao.py``            | Data Access for the ``Type`` model and ``types`` MySQL table.                                |
+---------------------------+----------------------------------------------------------------------------------------------+
| ``userDao.py``            | Data Access for the ``User`` model and ``users`` MySQL table.                                |
+---------------------------+----------------------------------------------------------------------------------------------+