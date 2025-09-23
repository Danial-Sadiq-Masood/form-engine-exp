export const schema = {
  title: "My Survey",
  model: {
    instance: {
      id: "mysurvey",
      version: "2014083101",
      data: {
        firstname: "",
        lastname: "",
        age: "",
        years_in_job: "",
        years_in_job1: "",
        meta: {
          instanceID: "",
          instanceName: "",
        },
      },
    },
    /**
    path (XForm-like path /data/firstname)

    type

    required

    calculate (JS function) this value is readonly

    asyncCalculate (JS function) this value is readonly, get something from server etc

    preload (JS function)

    relevant (JS function)

    constraint (JS function)

    dependsOn (array of paths, to avoid expression parsing)
     */
    binds: [
      {
        path: "/data/firstname",
        type: "string",
        required: true,
      },
      {
        path: "/data/lastname",
        type: "string",
        dependsOn: ["/data/firstname"],
        asyncCalculate: async (dependsOn) => {
          await mockTimeout(3000);
          return dependsOn["/data/firstname"] + " //";
        },
      },
      {
        path: "/data/age",
        type: "integer",
        required: true,
      },
      {
        path: "/data/years_in_job",
        type: "integer",
        dependsOn: ["/data/age"],
        constraint: (val, dependsOn) => {
          return val < 105
            ? { error: false }
            : { error: true, message: "Value must be less than 105" };
        },
        asyncCalculate: async (dependsOn) => {
          await mockTimeout(3000);
          return 40 + dependsOn["/data/age"];
        },
      },
      {
        path: "/data/years_in_job1",
        type: "integer",
        dependsOn: ["/data/age", "/data/years_in_job"],
        constraint: (val, dependsOn) => {
          return val < 105
            ? { error: false }
            : { error: true, message: "Value must be less than 205" };
        },
        asyncCalculate: async (dependsOn) => {
          await mockTimeout(3000);
          return dependsOn["/data/years_in_job"] + dependsOn["/data/age"];
        },
      },
      {
        path: "/data/meta/instanceID",
        preload: "uid",
        type: "string",
      },
      {
        path: "/data/meta/instanceName",
        readonly: true,
        type: "string",
      },
    ],
  },
  controls: [
    {
      type: "input",
      ref: "/data/firstname",
      label: "What is your first name?",
    },
    {
      type: "input",
      ref: "/data/lastname",
      label: "What is your last name?",
    },
    {
      type: "input",
      ref: "/data/age",
      label: "What is your age?",
    },
  ],
};

const mockTimeout = async (time) => {
  return new Promise((res) => {
    setTimeout(res, time);
  })
}
