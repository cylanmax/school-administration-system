
## Prerequisites

- NodeJS v12.x.x or above
- Docker
- Bun (Optional)

<br>

## Package Structure

| S/N | Name                                                 | Type | Description                                                                                                                                                  |
| --- | ---------------------------------------------------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | external                                             | dir  | This holds the code for building external system which is required for question 2.<br><b>There is no need to modify anything inside or start it manually</b> |
| 2   | typescript                                           | dir  | This holds the base code which you should extend in order to fulfil the requirements                                                                         |
| 3   | NodeJS_Assessment.pdf                                | file | The specification for the assignment                                                                                                                         |
| 4   | README.md                                            | file | This file                                                                                                                                                    |
| 5   | data.sample.csv                                      | file | Sample csv for question 1                                                                                                                                    |
| 6   | school-administration-system.postman_collection.json | file | Postman script for uploading file                                                                                                                            |

<br>

## Exposed Port

| S/N | Application | Exposed Port |
| --- | ----------- | ------------ |
| 1   | database    | 33306        |
| 2   | external    | 5001         |
| 3   | applicaiton | 3000         |

<br>

## Commands

All the commands listed should be ran in ./typescript directory.

### Installing dependencies

```bash
npm install
```

<br>

### Starting Project

Starting the project in local environment.
This will start all the dependencies services i.e. database and external (folder).

```bash
npm start
```

<br>

### Running in watch mode

This will start the application in watch mode.

```bash
npm run dev
```

<br>

### Check local application is started

You should be able to call (GET) the following endpoint and get a 200 response

```
http://localhost:3000/api/healthcheck
```

<br>

### Check external system is started

You should be able to call (POST) the following endpoint and get a 200 response

```
  http://localhost:5001/students?class=2&offset=1&limit=2
```

<br>

## Extras

### Database

You can place your database migration scripts in typescript/database folder. <br>
It will be ran the first time MySQL docker container is first initialised. <br><br>
Please provide the instruction on how to initialise the database if you are not using the above method.

<br>

## FAQ

### Error when starting up

If you encounter the following error when running `npm start`, it is due to the slow startup of your database container.<br>
Please run `npm start` again.

```
[server.js]	ERROR	SequelizeConnectionError: Connection lost: The server closed the connection.
[server.js]	ERROR	Unable to start application
```

<br>





### API

You can import the included postman script (school-administration-system.postman_collection.json) into your postman to more easy to test.

## File Upload: 
### How do I upload file to /api/upload?

POST /api/upload



### Healthcheck: 

#### GET /api/healthcheck — app health.



### Get Student List (External): 
GET http://localhost:5001/students?class={classCode}&offset={offset}&limit={limit}

//This API is only get the external students count and the array of students details.




### Get Students By Class: 
GET /api/student/{classCode}?offset={offset}&limit={limit}

Example: /api/student/P1-1/?offset=0&limit=10

Query Params

|        | Description                     | Required |
| ------ | ------------------------------- | -------- |
| offset | *How many records to ignore*    | Yes      |
| limit  | *How many students to retrieve* | Yes      |

// This will combined external student + internal student and return total count of the students in the class and with the query params of offset and limit, it will have an array of students. Will have isExternal to define whether it is external student or internal student.




### Update Class Name: 
PUT /api/class/{classCode}

- JSON body { "className": "New Name"}
// To update the class name with the class code.



### Workload Report: 
GET /api/reports/workload

// it will return an array object that included all teachers with name and email, with the array of subject that have subject code, subject name, and numberOfClasses





My current specs
MacOS Tahoe 26.3
NodeJS 24
Bun 1.3.10 
//which is an NPM alternative which able to run typescript directly without ts-node
Docker Desktop 4.46.0
Github
VScode

Further Implementation
RBAC to make the API only allow access by specific role.
User Login function