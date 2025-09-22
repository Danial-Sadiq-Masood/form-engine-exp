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
        dependsOn : ['/data/firstname'],
        calculate : (dependsOn) => {
            return  dependsOn['/data/firstname'] + ' //'
        }
      },
      {
        path: "/data/age",
        type: "integer",
        required: true,
      },
      {
        path: "/data/years_in_job",
        type: "integer",
        dependsOn : ['/data/age'],
        calculate : (dependsOn) => {
            return  dependsOn['/data/age'] + 100;
        },
        constraint : (val,dependsOn) => {
            return  val < 105 ? {error : false} : {error : true, message: 'Value must be less than 105'};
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
